# Vocman Concierge: Technical Documentation

Vocman Concierge is a sophisticated, voice-enabled smart form assistant designed to streamline the process of gathering user information through natural conversation. This document outlines the technologies and tools used in its development.

## 🤖 AI & Intelligence Layer

The intelligence of Vocman Concierge is powered by state-of-the-art Large Language Models (LLMs) and browser-native APIs.

### 1. Google Gemini API (`gemini-1.5-flash`)
- **Role**: The core brain of the application.
- **Functions**:
    - **Information Extraction**: Analyzes unstructured user input (voice or text) to extract specific data points like Name, Address, and Hobbies.
    - **Dynamic Questioning**: Generates concise, context-aware follow-up questions based on the current state of the form.
    - **Intent Recognition**: Distinguishes between form data and general greetings (like "Hi") to maintain a smooth conversational flow.
- **SDK**: Utilizes the `@google/genai` TypeScript SDK for robust integration.

### 2. Web Speech API (`SpeechRecognition`)
- **Role**: Provides the "ears" for the application.
- **Function**: Converts spoken language into text in real-time directly within the browser, enabling a hands-free experience.
- **Implementation**: Uses a custom React hook/ref pattern to manage recognition states and handle transcripts.

---

## 💻 Programming & Frontend Stack

The application is built with a modern, performance-oriented web stack.

### 1. React 19 & TypeScript
- **Framework**: React 19 for building a reactive and component-based user interface.
- **Type Safety**: TypeScript ensures code reliability, better developer experience, and fewer runtime errors by enforcing strict data structures (e.g., `ExtractedInfo` interface).

### 2. Vite
- **Role**: Next-generation frontend tooling.
- **Benefits**: Provides extremely fast hot module replacement (HMR) and an optimized build pipeline for production.

### 3. Tailwind CSS 4.0
- **Styling**: Utility-first CSS framework for rapid UI development.
- **Design System**: Implements a custom "Dark Luxe" aesthetic with high-contrast typography and gold/accent highlights.
- **Accessibility**: Optimized color contrast ratios for better readability.

### 4. Motion (formerly Framer Motion)
- **Role**: Animation engine.
- **Usage**:
    - **Chat Transitions**: Smooth entrance animations for messages.
    - **Voice Visualizer**: Real-time frequency bar animations that react to the listening state.
    - **Summary Modal**: Elegant scale and fade transitions for the final manifest review.

### 5. Lucide React
- **Icons**: A library of beautiful, consistent SVG icons (e.g., `Bot`, `Mic`, `Send`, `X`) that enhance the visual hierarchy.

---

## 🛠️ Development & Deployment Tools

### 1. Local Development
- **Port**: Configured to run on `port 3000`.
- **Environment Variables**: Managed via `.env` files (see `.env.example` for required keys like `GEMINI_API_KEY`).

### 2. Linting & Formatting
- **TypeScript Compiler (`tsc`)**: Used for static type checking to ensure code quality.

---

## 🚀 How it Works (The Flow)

1.  **Input**: User speaks or types a response.
2.  **Processing**: The input is sent to the **Gemini API** along with the current form state.
3.  **Extraction**: Gemini returns a structured JSON object containing any identified fields.
4.  **Update**: The **Profile Manifest** (React state) updates in real-time.
5.  **Feedback**: Gemini generates the next concise prompt, which is displayed in the chat.
6.  **Submission**: User reviews the data in the **Summary Modal** and submits the manifest.
