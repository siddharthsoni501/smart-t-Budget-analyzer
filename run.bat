@echo off
echo Starting SmartBudget Backend...
start cmd /k "python backend/app.py"

echo Opening Frontend...
start http://127.0.0.1:5000

echo SmartBudget is now running!
