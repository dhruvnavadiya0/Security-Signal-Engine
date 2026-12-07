# How to Run Security Signal Engine

Follow these steps on Windows. Keep the project folder on your computer.

## 1. Install what you need

Install:

- Python 3.11 or newer
- Node.js 20.19 or newer (or 22.12 or newer)

To check they are installed, open PowerShell and run:

```powershell
python --version
node --version
npm --version
```

## 2. Set up the backend globally

In PowerShell, go to the project folder. For example:

```powershell
cd "$HOME\Desktop\Security Signal Engine - Copy"
```

Then install the backend into your regular Python installation:

```powershell
cd security-signal-engine
python -m pip install --upgrade pip
python -m pip install -e .
```

## 3. Set up the frontend

Open a **second** PowerShell window. Go to the project folder, then install the frontend:

```powershell
cd "$HOME\Desktop\Security Signal Engine - Copy\frontend"
npm ci
```

You only need to do steps 2 and 3 once for this computer. Keep both PowerShell windows open for the next step.

## 4. Start the app

In the **first** PowerShell window, start the backend:

```powershell
cd "$HOME\Desktop\Security Signal Engine - Copy\security-signal-engine"
python -m src.cli server --host 127.0.0.1 --port 8000
```

In the **second** PowerShell window, start the frontend:

```powershell
cd "$HOME\Desktop\Security Signal Engine - Copy\frontend"
npm run dev
```

Open this address in your browser:

**http://localhost:5173**

## 5. Use the app

1. Enter a project folder path, or upload a ZIP file.
2. Select **Map project structure** to view the project map.
3. Select **Run security scan** to scan the project.
4. Review the results and generated report.

For a website scan, enter a website URL only if you own it or have permission to test it.

## 6. Stop the app

In each PowerShell window, press **Ctrl+C**.

## Optional tools

The app can run without these tools. Install Semgrep for extra source code checks. Install and run Ollama with the model `llama3.1` for local AI explanations. Without Ollama, the app uses its built-in fallback explanations.

## Troubleshooting

- If a command is not recognized, install Python or Node.js, then close and reopen PowerShell.
- If the page cannot connect, make sure both the backend and frontend are running in their own PowerShell windows.
- If port 8000 or 5173 is already in use, close the other app using that port and try again.
