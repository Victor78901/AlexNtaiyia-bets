# Face Recognition System

A web-based real-time face recognition system using face-api.js that runs entirely in the browser.

## Features

- **Real-time Face Detection**: Detects faces in real-time from your webcam
- **Face Recognition**: Recognizes and identifies registered faces
- **Face Registration**: Register new faces with custom names
- **Expression Detection**: Detects facial expressions (happy, sad, angry, etc.)
- **Detection Logging**: Keeps a log of all face detections
- **Local Storage**: Registered faces are saved in browser's localStorage
- **Responsive Design**: Works on desktop and tablet devices

## How to Use

### 1. Open the Application

Simply open `index.html` in a modern web browser (Chrome, Firefox, Edge, or Safari).

### 2. Wait for Models to Load

The application will automatically load the face recognition models from CDN. This may take a few seconds. You'll see a loading spinner until the models are ready.

### 3. Start the Camera

Click the "Start Camera" button. The browser will ask for camera permissions - click "Allow" to proceed.

### 4. Register Faces

1. Enter a name in the "Person Name" field
2. Position your face clearly in the camera view
3. Click "Capture & Register"
4. The face will be registered and saved

**Tip**: For better recognition accuracy, register multiple samples of the same person (3-5 samples) from different angles.

### 5. View Recognitions

Once faces are registered, the system will automatically recognize them in real-time and display their names on the video feed.

## Technical Details

### Technologies Used

- **face-api.js**: JavaScript face detection and recognition library
- **HTML5 Canvas**: For drawing detection overlays
- **WebRTC**: For camera access
- **LocalStorage**: For persisting registered faces
- **Vanilla JavaScript**: No frameworks required

### Model Information

The system uses the following pre-trained models:
- TinyFaceDetector: Lightweight face detection
- FaceLandmark68Net: 68-point facial landmark detection
- FaceRecognitionNet: Face descriptor extraction for recognition
- FaceExpressionNet: Facial expression recognition

### Recognition Threshold

The system uses a Euclidean distance threshold of 0.6 for face matching. Lower values mean stricter matching (fewer false positives but more false negatives).

## Browser Requirements

- Modern browser with WebRTC support
- Camera/webcam access
- JavaScript enabled
- Internet connection (for loading models from CDN)

## Privacy

- All face data is stored locally in your browser's localStorage
- No data is sent to external servers
- Models are loaded from a CDN but all processing happens locally
- You can clear registered faces by clicking the "Delete" button or clearing browser data

## Troubleshooting

### Camera not working?
- Ensure you've granted camera permissions
- Check if another application is using the camera
- Try refreshing the page

### Models not loading?
- Check your internet connection
- The models are loaded from jsdelivr CDN
- Try disabling any ad blockers or VPNs

### Poor recognition accuracy?
- Ensure good lighting
- Position face clearly in the frame
- Register multiple samples per person
- Avoid extreme angles or occlusions

## File Structure

```
.
├── index.html      # Main HTML file
├── styles.css      # Styling
├── app.js          # Application logic
└── README.md       # This file
```

## Running the Application

### Option 1: Direct File Opening
Simply double-click `index.html` to open it in your default browser.

### Option 2: Local Server (Recommended)
For better compatibility, serve the files using a local server:

```bash
# Using Python 3
python -m http.server 8000

# Using Node.js (if you have http-server installed)
npx http-server

# Using PHP
php -S localhost:8000
```

Then navigate to `http://localhost:8000` in your browser.

## Future Enhancements

Potential improvements that could be added:
- Export/import registered faces
- Face recognition confidence scores
- Multiple face tracking with IDs
- Photo capture on recognition
- Dark mode toggle
- Mobile app version
- Backend integration for multi-device sync

## License

This project is open source and available for personal and educational use.

## Credits

Built with [face-api.js](https://github.com/justadudewhohacks/face-api.js) by Vincent Mühler.