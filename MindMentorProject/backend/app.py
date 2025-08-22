import json
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS # To allow cross-origin requests from your frontend
import os

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

# --- Configuration ---
# WARNING: Hardcoding API keys is NOT recommended for production.
# This is done for simplified local testing.
API_KEY = "AIzaSyAfji3qKkJI67XqRPYhlG3ccPZZ18sPccw" # Replace with your actual Gemini API Key here!

if not API_KEY or API_KEY == "YOUR_API_KEY_HERE":
    print("Error: API_KEY is not set or is still the placeholder. Please replace 'YOUR_API_KEY_HERE' in app.py with your actual Gemini API key.")
    exit()

# Gemini API endpoint for gemini-2.0-flash
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={API_KEY}"

# --- API Endpoint for AI Interaction ---
@app.route('/analyze', methods=['POST'])
def analyze_text():
    data = request.json
    user_input = data.get('userInput', '')
    action_type = data.get('actionType', '')

    if not user_input and action_type != 'timetable':
        return jsonify({"error": "Input cannot be empty for this action."}), 400

    prompt_prefix = "You are a helpful and knowledgeable educational assistant named Mind Mentor. Provide clear, concise, and accurate information. Always maintain an encouraging and supportive tone."
    prompt = ""

    if action_type == 'answer':
        prompt = f"{prompt_prefix}\n\nUser wants help with the following question/problem:\n\"{user_input}\"\n\nPlease provide a detailed explanation or solution. Break down complex topics into easy-to-understand steps. If it's a math problem, show the steps clearly. If it's a conceptual question, explain it thoroughly."
    elif action_type == 'quiz':
        prompt = f"{prompt_prefix}\n\nUser wants a quiz based on the following topic or subject: \"{user_input}\".\n\nPlease generate a short quiz (e.g., 3-5 questions) with multiple-choice or short-answer questions. Include the correct answers at the end of the quiz. Format it clearly with question numbers and options/spaces for answers. Provide the quiz and answers in a clear, readable format."
    elif action_type == 'definition':
        prompt = f"{prompt_prefix}\n\nUser wants a definition for the term: \"{user_input}\".\n\nPlease provide a clear, concise, and easy-to-understand definition. Include a simple example if appropriate."
    elif action_type == 'timetable':
        input_text = f"If the user provided specific subjects or preferences (\"${user_input}\"), incorporate them." if user_input else "Generate a general, effective daily study timetable for a student, including subjects like Math, Science, English, Social Studies, and breaks. Suggest reasonable time blocks for each activity."
        prompt = f"{prompt_prefix}\n\nUser wants a study timetable. {input_text}"
    else:
        return jsonify({"error": "Invalid action type provided."}), 400

    headers = {
        'Content-Type': 'application/json'
    }

    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": prompt}]
            }
        ]
    }

    try:
        response = requests.post(API_URL, headers=headers, data=json.dumps(payload))
        response.raise_for_status()
        response_data = response.json()

        if response_data.get("candidates") and len(response_data["candidates"]) > 0 and \
           response_data["candidates"][0].get("content") and \
           response_data["candidates"][0]["content"].get("parts") and \
           len(response_data["candidates"][0]["content"]["parts"]) > 0:
            ai_text = response_data["candidates"][0]["content"]["parts"][0]["text"]
            return jsonify({"response": ai_text}), 200
        else:
            return jsonify({"error": "No valid response from AI. Please try again."}), 500

    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Error connecting to AI service: {e}"}), 500
    except json.JSONDecodeError:
        return jsonify({"error": "Could not decode JSON response from AI service."}), 500
    except Exception as e:
        return jsonify({"error": f"An unexpected error occurred: {e}"}), 500

# --- Run the Flask app ---
if __name__ == '__main__':
    app.run(debug=True, port=5000) # Run on port 5000
