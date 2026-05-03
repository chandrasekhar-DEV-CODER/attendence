import cv2
import numpy as np
from flask import Flask, Response, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
from deepface import DeepFace
from pymongo import MongoClient
import certifi
from datetime import datetime, timedelta
import threading
import time
import os
from dotenv import load_dotenv
from typing import Optional, Any

load_dotenv()

app = Flask(__name__)
CORS(app)

# --- CONFIGURATION ---
MONGO_URI = os.getenv("MONGO_URI", "mongodb+srv://bannu102305_db_user:chandu1023@cluster0.aokbkme.mongodb.net/?appName=Cluster0")
DB_NAME = "AttendanceSystem"
LOG_COLLECTION = "Logs"
USER_COLLECTION = "RegisteredUsers"

RECOGNITION_MODEL = "ArcFace"
THRESHOLD = 0.45

# Database Initialization
try:
    client = MongoClient(MONGO_URI, tlsCAFile=certifi.where())
    db = client[DB_NAME]
    attendance_col = db[LOG_COLLECTION]
    users_col = db[USER_COLLECTION]
    print("Connected to MongoDB Atlas")
except Exception as e:
    print(f"Connection Error: {e}")

# Global memory for synced data
known_embeddings = []
known_names = []

# Application State
class AppState:
    def __init__(self):
        self.mode: str = 'IDLE' # IDLE, ENROLLING, ATTENDANCE
        
        # Enrollment state
        self.enroll_student_id: Optional[str] = None
        self.enroll_name: Optional[str] = None
        self.enroll_samples: list = []
        self.enroll_status: str = ""
        
        # Attendance state
        self.attendance_end_time: Optional[datetime] = None
        self.last_matched: Optional[str] = None
        self.yolo_model: Any = YOLO("yolov8n.pt") # Detection model
        
state = AppState()
lock = threading.Lock()
current_frame = None

def sync_from_cloud():
    """Download all face signatures from MongoDB Atlas into memory."""
    global known_embeddings, known_names
    print("Syncing face signatures from Cloud...")
    with lock:
        known_embeddings = []
        known_names = []
        
        users = users_col.find({})
        for user in users:
            if "embedding" in user:
                known_embeddings.append(np.array(user["embedding"]))
                known_names.append(user["name"])
    print(f"Loaded {len(known_names)} signatures from Atlas.")

sync_from_cloud()

def mark_attendance(name):
    """Log attendance in MongoDB with a 10-minute cooldown."""
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    
    last_log = attendance_col.find_one({"name": name, "date": today}, sort=[("timestamp", -1)])
    
    if last_log:
        if now - last_log["timestamp"] < timedelta(minutes=10):
            return # Skip if recognized too recently
            
    attendance_col.insert_one({
        "name": name,
        "timestamp": now,
        "date": today,
        "status": "Present"
    })
    print(f"Attendance Marked: {name}")

def camera_thread():
    global current_frame
    cap = cv2.VideoCapture(0)
    
    while True:
        ret, frame = cap.read()
        if not ret:
            time.sleep(0.1)
            continue
            
        with lock:
            current_frame = frame.copy()
            current_mode = state.mode
            
        if current_mode == 'ENROLLING':
            cv2.putText(frame, f"Enrolling {state.enroll_name}", (30, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 0), 2)
            cv2.putText(frame, f"Captured: {len(state.enroll_samples)}/3", (30, 80), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
                
        elif current_mode == 'ATTENDANCE':
            end_time = state.attendance_end_time
            if end_time is not None and datetime.now() > end_time:
                with lock:
                    state.mode = 'IDLE'
                    print("Attendance session ended due to timeout.")
            else:
                results = state.yolo_model.predict(frame, conf=0.5, verbose=False)
                for result in results:
                    for box in result.boxes:
                        if int(box.cls[0]) == 0: # Person
                            x1, y1, x2, y2 = map(int, box.xyxy[0])
                            
                            # Fix out of bounds bounding boxes
                            h, w = frame.shape[:2]
                            x1, y1 = max(0, x1), max(0, y1)
                            x2, y2 = min(w, x2), min(h, y2)
                            
                            face = frame[y1:y2, x1:x2]
                            
                            if face.size > 0 and x2 > x1 and y2 > y1:
                                try:
                                    target = DeepFace.represent(face, model_name=RECOGNITION_MODEL, enforce_detection=False)[0]["embedding"]
                                    if len(known_embeddings) > 0:
                                        similarities = [np.dot(target, k)/(np.linalg.norm(target)*np.linalg.norm(k)) for k in known_embeddings]
                                        max_sim = np.max(similarities)
                                        
                                        label = "Unknown"
                                        color = (0, 0, 255)
                                        
                                        if max_sim > THRESHOLD:
                                            label = known_names[np.argmax(similarities)]
                                            color = (0, 255, 0)
                                            mark_attendance(label)
                                            state.last_matched = label
                                            
                                        cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
                                        cv2.putText(frame, f"{label} ({max_sim:.2f})", (x1, y1-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
                                except Exception as e:
                                    pass
                
                end_time_for_ui = state.attendance_end_time
                if end_time_for_ui is not None:
                    remaining = (end_time_for_ui - datetime.now()).total_seconds()
                    cv2.putText(frame, f"Tracking: {int(remaining)}s left", (30, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 2)
                
        else:
            cv2.putText(frame, "System Idle", (30, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (200, 200, 200), 2)

        with lock:
            current_frame = frame.copy()
            
    cap.release()

# Start background camera thread
threading.Thread(target=camera_thread, daemon=True).start()

def generate_frames():
    while True:
        with lock:
            frame = current_frame.copy() if current_frame is not None else None
            
        if frame is not None:
            ret, buffer = cv2.imencode('.jpg', frame)
            if ret:
                frame_bytes = buffer.tobytes()
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        time.sleep(0.05) # Prevent CPU hogging

@app.route('/video_feed')
def video_feed():
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/status', methods=['GET'])
def get_status():
    with lock:
        return jsonify({
            'mode': state.mode,
            'enroll_status': state.enroll_status,
            'last_matched': state.last_matched,
            'samples_captured': len(state.enroll_samples)
        })

@app.route('/enroll/start', methods=['POST'])
def enroll_start():
    data = request.json
    student_id = data.get('student_id')
    name = data.get('name')
    
    if not student_id or not name:
        return jsonify({'error': 'student_id and name required'}), 400
        
    with lock:
        state.mode = 'ENROLLING'
        state.enroll_student_id = student_id
        state.enroll_name = name
        state.enroll_samples = []
        state.enroll_status = "Waiting for captures"
        
    return jsonify({'message': f'Started enrollment for {name}'})

@app.route('/enroll/capture', methods=['POST'])
def enroll_capture():
    global current_frame
    with lock:
        if state.mode != 'ENROLLING':
            return jsonify({'error': 'Not in enrolling mode'}), 400
        frame = current_frame.copy() if current_frame is not None else None
        
    if frame is None:
        return jsonify({'error': 'No camera feed available'}), 500
        
    try:
        # Generate 512-D ArcFace embedding
        res = DeepFace.represent(frame, model_name=RECOGNITION_MODEL, enforce_detection=True)
        if res:
            embedding = res[0]["embedding"]
            with lock:
                state.enroll_samples.append(embedding)
                samples_count = len(state.enroll_samples)
                
            if samples_count >= 3:
                # Average and save
                with lock:
                    master_embedding = np.mean(state.enroll_samples, axis=0).tolist()
                    student_id = state.enroll_student_id
                    name = state.enroll_name
                    
                users_col.update_one(
                    {"student_id": student_id},
                    {"$set": {"name": name, "embedding": master_embedding, "updated": datetime.now()}},
                    upsert=True
                )
                sync_from_cloud()
                with lock:
                    state.mode = 'IDLE'
                    state.enroll_status = "Enrollment Complete!"
                return jsonify({'message': 'Captured and Saved to DB!', 'samples': samples_count, 'complete': True})
                
            return jsonify({'message': 'Captured successfully', 'samples': samples_count, 'complete': False})
    except Exception as e:
        return jsonify({'error': 'Face not clear. Adjust lighting and try again.'}), 400

@app.route('/attendance/start', methods=['POST'])
def attendance_start():
    data = request.json
    duration = data.get('duration', 60) # Default 60 seconds
    
    with lock:
        state.mode = 'ATTENDANCE'
        state.attendance_end_time = datetime.now() + timedelta(seconds=int(duration))
        state.last_matched = None
        
    return jsonify({'message': f'Started attendance tracking for {duration} seconds'})

@app.route('/stop', methods=['POST'])
def stop_all():
    with lock:
        state.mode = 'IDLE'
        state.enroll_samples = []
        
    return jsonify({'message': 'System stopped. Back to IDLE.'})

@app.route('/sync', methods=['POST'])
def sync_data():
    sync_from_cloud()
    return jsonify({'message': 'Synced from cloud successfully.'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
