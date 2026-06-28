// DOM Elements
const video = document.getElementById('video');
const overlay = document.getElementById('overlay');
const loading = document.getElementById('loading');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const registerBtn = document.getElementById('registerBtn');
const personNameInput = document.getElementById('personName');
const modelStatus = document.getElementById('modelStatus');
const cameraStatus = document.getElementById('cameraStatus');
const faceCount = document.getElementById('faceCount');
const registrationStatus = document.getElementById('registrationStatus');
const registeredFacesList = document.getElementById('registeredFaces');
const detectionLog = document.getElementById('detectionLog');

// State
let isStreaming = false;
let stream = null;
let labeledFaceDescriptors = {};
let detectionInterval = null;
let lastDetectedFaces = new Set();

// Model URLs
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';

// Initialize the application
async function init() {
    try {
        // Load face-api.js models
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);

        modelStatus.textContent = 'Ready';
        modelStatus.style.color = '#28a745';
        startBtn.disabled = false;
        loading.classList.add('hidden');

        // Load registered faces from localStorage
        loadRegisteredFaces();

        // Event listeners
        startBtn.addEventListener('click', startCamera);
        stopBtn.addEventListener('click', stopCamera);
        registerBtn.addEventListener('click', registerFace);

    } catch (error) {
        console.error('Error loading models:', error);
        modelStatus.textContent = 'Error';
        modelStatus.style.color = '#dc3545';
        loading.innerHTML = '<p style="color: #dc3545;">Error loading models. Please refresh the page.</p>';
    }
}

// Start camera
async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'user'
            }
        });

        video.srcObject = stream;
        await video.play();

        isStreaming = true;
        cameraStatus.textContent = 'Active';
        cameraStatus.style.color = '#28a745';
        startBtn.disabled = true;
        stopBtn.disabled = false;
        registerBtn.disabled = false;

        // Setup canvas
        const displaySize = { width: video.videoWidth, height: video.videoHeight };
        faceapi.matchDimensions(overlay, displaySize);

        // Start detection
        detectionInterval = setInterval(async () => {
            if (!isStreaming) return;

            const detections = await faceapi.detectAllFaces(
                video,
                new faceapi.TinyFaceDetectorOptions()
            )
            .withFaceLandmarks()
            .withFaceDescriptors()
            .withFaceExpressions();

            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            // Clear canvas
            const ctx = overlay.getContext('2d');
            ctx.clearRect(0, 0, overlay.width, overlay.height);

            // Update face count
            faceCount.textContent = detections.length;

            // Draw detections and recognize faces
            detections.forEach((detection, index) => {
                const box = detection.detection.box;
                const descriptor = detection.descriptor;

                // Draw box
                ctx.strokeStyle = '#00ff00';
                ctx.lineWidth = 2;
                ctx.strokeRect(box.x, box.y, box.width, box.height);

                // Try to recognize face
                const recognizedName = recognizeFace(descriptor);

                // Draw label
                ctx.fillStyle = '#00ff00';
                ctx.fillRect(box.x, box.y - 30, box.width, 30);
                ctx.fillStyle = '#000';
                ctx.font = '16px Arial';
                ctx.fillText(
                    recognizedName || `Face ${index + 1}`,
                    box.x + 5,
                    box.y - 8
                );

                // Log detection
                if (recognizedName && !lastDetectedFaces.has(recognizedName)) {
                    addLogEntry(`${recognizedName} detected`);
                    lastDetectedFaces.add(recognizedName);
                }
            });

            // Clear last detected faces after 3 seconds
            setTimeout(() => {
                lastDetectedFaces.clear();
            }, 3000);

        }, 100);

    } catch (error) {
        console.error('Error starting camera:', error);
        cameraStatus.textContent = 'Error';
        cameraStatus.style.color = '#dc3545';
        alert('Unable to access camera. Please ensure camera permissions are granted.');
    }
}

// Stop camera
function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    if (detectionInterval) {
        clearInterval(detectionInterval);
        detectionInterval = null;
    }

    isStreaming = false;
    cameraStatus.textContent = 'Inactive';
    cameraStatus.style.color = '#667eea';
    startBtn.disabled = false;
    stopBtn.disabled = true;
    registerBtn.disabled = true;

    // Clear canvas
    const ctx = overlay.getContext('2d');
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    faceCount.textContent = '0';
}

// Register a new face
async function registerFace() {
    const personName = personNameInput.value.trim();

    if (!personName) {
        showStatus('Please enter a name', 'error');
        return;
    }

    if (!isStreaming) {
        showStatus('Please start the camera first', 'error');
        return;
    }

    try {
        // Detect face
        const detection = await faceapi.detectSingleFace(
            video,
            new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

        if (!detection) {
            showStatus('No face detected. Please position your face in the camera.', 'error');
            return;
        }

        // Store face descriptor
        const descriptor = Array.from(detection.descriptor);

        if (!labeledFaceDescriptors[personName]) {
            labeledFaceDescriptors[personName] = [];
        }

        labeledFaceDescriptors[personName].push(descriptor);

        // Save to localStorage
        saveRegisteredFaces();

        // Update UI
        updateRegisteredFacesList();
        showStatus(`Face registered for ${personName}`, 'success');
        personNameInput.value = '';

        addLogEntry(`New face registered: ${personName}`);

    } catch (error) {
        console.error('Error registering face:', error);
        showStatus('Error registering face. Please try again.', 'error');
    }
}

// Recognize a face
function recognizeFace(descriptor) {
    const descriptorArray = Array.from(descriptor);

    for (const [name, descriptors] of Object.entries(labeledFaceDescriptors)) {
        for (const storedDescriptor of descriptors) {
            const distance = faceapi.euclideanDistance(descriptorArray, storedDescriptor);

            // Threshold for recognition (0.6 is commonly used)
            if (distance < 0.6) {
                return name;
            }
        }
    }

    return null;
}

// Save registered faces to localStorage
function saveRegisteredFaces() {
    try {
        localStorage.setItem('registeredFaces', JSON.stringify(labeledFaceDescriptors));
    } catch (error) {
        console.error('Error saving to localStorage:', error);
    }
}

// Load registered faces from localStorage
function loadRegisteredFaces() {
    try {
        const saved = localStorage.getItem('registeredFaces');
        if (saved) {
            labeledFaceDescriptors = JSON.parse(saved);
            updateRegisteredFacesList();
        }
    } catch (error) {
        console.error('Error loading from localStorage:', error);
    }
}

// Update registered faces list UI
function updateRegisteredFacesList() {
    const names = Object.keys(labeledFaceDescriptors);

    if (names.length === 0) {
        registeredFacesList.innerHTML = '<p class="empty-message">No faces registered yet</p>';
        return;
    }

    registeredFacesList.innerHTML = names.map(name => {
        const count = labeledFaceDescriptors[name].length;
        const date = new Date().toLocaleDateString();
        const initial = name.charAt(0).toUpperCase();

        return `
            <div class="registered-face">
                <div class="face-avatar">${initial}</div>
                <div class="face-info">
                    <div class="face-name">${name}</div>
                    <div class="face-date">${count} sample(s)</div>
                </div>
                <button class="delete-btn" onclick="deleteFace('${name}')">Delete</button>
            </div>
        `;
    }).join('');
}

// Delete a registered face
function deleteFace(name) {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
        delete labeledFaceDescriptors[name];
        saveRegisteredFaces();
        updateRegisteredFacesList();
        addLogEntry(`Deleted face: ${name}`);
    }
}

// Show status message
function showStatus(message, type) {
    registrationStatus.textContent = message;
    registrationStatus.className = `status-message ${type}`;

    setTimeout(() => {
        registrationStatus.className = 'status-message';
    }, 3000);
}

// Add log entry
function addLogEntry(message) {
    const time = new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
        <div class="time">${time}</div>
        <div class="message">${message}</div>
    `;

    // Remove empty message if present
    const emptyMessage = detectionLog.querySelector('.empty-message');
    if (emptyMessage) {
        emptyMessage.remove();
    }

    detectionLog.insertBefore(entry, detectionLog.firstChild);

    // Keep only last 50 entries
    while (detectionLog.children.length > 50) {
        detectionLog.removeChild(detectionLog.lastChild);
    }
}

// Initialize when page loads
window.addEventListener('DOMContentLoaded', init);