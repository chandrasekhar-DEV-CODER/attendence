# FaceTrack Pro - Attendance System

Welcome to the FaceTrack Pro system! This application is split into three parts that must be run together:
1. **The Python Computer Vision Service** (Handles the camera and AI)
2. **The Node.js Server** (Handles the database and login security)
3. **The React Frontend** (The user interface you see in your browser)

If you have zero programming knowledge, just follow these exact steps below to start the application.

---

### Step 1: Open 3 Separate Command Prompt Windows
You will need three terminal windows open at the same time. Open "Command Prompt" or "PowerShell" on your computer three times.

---

### Step 2: Start the Python AI Service (Terminal 1)
In your **first** terminal, copy and paste these exact commands, pressing Enter after each one:

```cmd
cd cv_service
pip install -r requirements.txt
python app.py
```
*Leave this window open. You will see text scrolling indicating the AI is ready.*

---

### Step 3: Start the Secure Database Server (Terminal 2)
In your **second** terminal, copy and paste these exact commands, pressing Enter after each one:

```cmd
cd server
npm install
node server.js
```
*Leave this window open. It should say "Connected to MongoDB Atlas".*

---

### Step 4: Start the User Interface (Terminal 3)
In your **third** terminal, copy and paste these exact commands, pressing Enter after each one:

```cmd
cd client
npm install
npm run dev
```
*Leave this window open.*

---

### Step 5: Open the App in Your Browser!
Once all three black windows are running, open Google Chrome or Safari and go to:
👉 **http://localhost:5173**

**Login Details:**
- **Username:** `chandra`
- **Password:** `chandu1023@@`

---

### How to Close the App
When you are done using the system, go to all three of your terminal windows, click inside them, and press **`Ctrl + C`** on your keyboard to stop the servers. Then you can close the windows.
