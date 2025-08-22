// Base URL for your Flask backend
const BACKEND_URL = 'http://127.0.0.1:5000'; // Flask's default development server address

// Get DOM elements
const userInputTextarea = document.getElementById('user-input');
const btnAnswer = document.getElementById('btn-answer');
const btnQuiz = document.getElementById('btn-quiz');
const btnDefinition = document.getElementById('btn-definition');
const btnTimetable = document.getElementById('btn-timetable');
const btnExportPdf = document.getElementById('btn-export-pdf');
const loadingIndicator = document.getElementById('loading-indicator');
const errorDisplay = document.getElementById('error-display');
const errorMessage = document.getElementById('error-message');
const aiResponseContainer = document.getElementById('ai-response-container');
const aiResponseContent = document.getElementById('ai-response-content');

// Custom Modal elements
const customModal = document.getElementById('custom-modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalOkButton = document.getElementById('modal-ok-button');

let currentUserInput = ""; // To store user input for PDF export
let currentAiResponse = ""; // To store AI response for PDF export

// --- Helper Functions ---

function showCustomModal(title, message) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    customModal.classList.remove('hidden');
}

function hideCustomModal() {
    customModal.classList.add('hidden');
}

function setLoading(isLoading) {
    const buttons = [btnAnswer, btnQuiz, btnDefinition, btnTimetable];
    buttons.forEach(button => {
        button.disabled = isLoading;
        if (isLoading) {
            button.classList.add('opacity-50', 'cursor-not-allowed');
        } else {
            button.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    });

    userInputTextarea.disabled = isLoading;
    if (isLoading) {
        userInputTextarea.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        userInputTextarea.classList.remove('opacity-50', 'cursor-not-allowed');
    }

    btnExportPdf.disabled = isLoading || !currentAiResponse;
    if (isLoading || !currentAiResponse) {
        btnExportPdf.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        btnExportPdf.classList.remove('opacity-50', 'cursor-not-allowed');
    }


    if (isLoading) {
        loadingIndicator.classList.remove('hidden');
        errorDisplay.classList.add('hidden');
        aiResponseContainer.classList.add('hidden');
    } else {
        loadingIndicator.classList.add('hidden');
    }
}

// --- Event Listeners ---

// Placeholder behavior for textarea
userInputTextarea.addEventListener('focus', () => {
    if (userInputTextarea.value === "e.g., 'Explain photosynthesis in simple terms', 'Generate a quiz on World War 2', 'Define electromagnetism', or 'Generate a study timetable for high school students with 3 hours of study per day'.") {
        userInputTextarea.value = '';
        userInputTextarea.style.color = '#333333';
    }
});

userInputTextarea.addEventListener('blur', () => {
    if (userInputTextarea.value.trim() === '') {
        userInputTextarea.value = "e.g., 'Explain photosynthesis in simple terms', 'Generate a quiz on World War 2', 'Define electromagnetism', or 'Generate a study timetable for high school students with 3 hours of study per day'.";
        userInputTextarea.style.color = '#808080';
    }
});

btnAnswer.addEventListener('click', () => handleAIRequest('answer'));
btnQuiz.addEventListener('click', () => handleAIRequest('quiz'));
btnDefinition.addEventListener('click', () => handleAIRequest('definition'));
btnTimetable.addEventListener('click', () => handleAIRequest('timetable'));
btnExportPdf.addEventListener('click', exportPdfReport);
modalOkButton.addEventListener('click', hideCustomModal);

// --- Main AI Request Handler ---

async function handleAIRequest(actionType) {
    let userInput = userInputTextarea.value.trim();

    // Treat placeholder as empty input
    if (userInput === "e.g., 'Explain photosynthesis in simple terms', 'Generate a quiz on World War 2', 'Define electromagnetism', or 'Generate a study timetable for high school students with 3 hours of study per day'.") {
        userInput = "";
    }

    if (!userInput && actionType !== 'timetable') {
        showCustomModal('Input Required', `Please provide input for ${actionType} before proceeding.`);
        return;
    }

    currentUserInput = userInput; // Store for PDF export
    setLoading(true);
    aiResponseContent.innerHTML = ''; // Clear previous response
    errorMessage.textContent = ''; // Clear previous error
    errorDisplay.classList.add('hidden');
    aiResponseContainer.classList.add('hidden');


    try {
        const response = await fetch(`${BACKEND_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ userInput, actionType }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        currentAiResponse = data.response; // Store for PDF export
        aiResponseContent.innerHTML = currentAiResponse.replace(/\n/g, '<br/>'); // Display with line breaks
        aiResponseContainer.classList.remove('hidden');
        btnExportPdf.disabled = false; // Enable export button
        btnExportPdf.classList.remove('opacity-50', 'cursor-not-allowed');

    } catch (err) {
        console.error('Error:', err);
        errorMessage.textContent = `Failed to get response: ${err.message}. Please ensure the Python backend is running.`;
        errorDisplay.classList.remove('hidden');
        currentAiResponse = ""; // Clear stored response on error
        btnExportPdf.disabled = true; // Disable export button on error
        btnExportPdf.classList.add('opacity-50', 'cursor-not-allowed');
    } finally {
        setLoading(false);
    }
}

// --- PDF Export Function ---

async function exportPdfReport() {
    if (!currentAiResponse) {
        showCustomModal('Export Failed', 'Please generate content first to create a report before exporting to PDF.');
        return;
    }

    try {
        // jsPDF is loaded via CDN script tag in index.html, so it should be available globally
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.setFontSize(22);
        doc.text('Mind Mentor Edubot Report', 105, 20, null, null, 'center');

        doc.setFontSize(12);
        doc.setLineHeightFactor(1.5);

        let yOffset = 40;

        // Add User Input
        doc.setFontSize(14);
        doc.text('Your Query/Request:', 10, yOffset);
        yOffset += 10;
        doc.setFontSize(12);
        const userInputForPdf = currentUserInput || "No specific input provided for this action.";
        const userInputLines = doc.splitTextToSize(userInputForPdf, 180);
        doc.text(userInputLines, 10, yOffset);
        yOffset += (userInputLines.length * 7) + 10;

        // Add AI Response
        doc.setFontSize(14);
        doc.text('Mind Mentor\'s Response:', 10, yOffset);
        yOffset += 10;
        doc.setFontSize(12);

        const responseLines = doc.splitTextToSize(currentAiResponse, 180);
        for (const line of responseLines) {
            if (yOffset > 280) {
                doc.addPage();
                yOffset = 20;
            }
            doc.text(line, 10, yOffset);
            yOffset += 7;
        }

        doc.save('Mind_Mentor_Edubot_Report.pdf');
        showCustomModal('PDF Exported', 'Report generated successfully and downloaded!');
    } catch (err) {
        console.error('Error exporting PDF:', err);
        showCustomModal('Export Error', `Failed to generate PDF: ${err.message}.`);
    }
}

// Initial state on page load
document.addEventListener('DOMContentLoaded', () => {
    setLoading(false); // Ensure buttons are enabled initially
    userInputTextarea.style.color = '#808080'; // Set placeholder color initially
});
