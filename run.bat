@echo off
echo Starting DocuSense AI Server...
call .venv\Scripts\activate.bat
uvicorn app.main:app --reload