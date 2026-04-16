# Vocman Concierge

A voice-enabled smart form assistant.

## Local Setup Instructions

To run this application on your local machine, follow these steps:

### 1. Prerequisites
- **Node.js**: Ensure you have Node.js installed (v18 or higher recommended).
- **npm**: Comes with Node.js.

### 2. Clone and Install
```bash
# Navigate to the project directory
npm install
```

### 3. Environment Configuration
1. Create a file named **`.env`** in the root directory.
2. Copy the contents of `.env.example` into your new `.env` file.
3. Add your **Gemini API Key**:
   ```env
   GEMINI_API_KEY="your_actual_api_key_here"
   ```
   *Note: The app will show a warning if the key is missing or incorrect.*

### 4. Run the Application
```bash
npm run dev
```
The app will be available at `http://localhost:3000`.

### 5. Build for Production
```bash
npm run build
```
The static files will be generated in the `dist/` folder.

---

## Technologies Used
See [TECH_STACK.md](./TECH_STACK.md) for a detailed breakdown of the AI and programming tools used in this project.
