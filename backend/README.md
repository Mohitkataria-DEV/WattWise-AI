\# WattWise AI — Backend



The backend of WattWise AI is built using \*\*FastAPI\*\* and provides REST APIs for household energy monitoring, consumption analysis, forecasting, and AI-powered assistance.



\## Technology Stack



\- FastAPI

\- Python

\- SQLAlchemy

\- SQLite

\- Pandas and NumPy

\- Scikit-learn

\- Joblib

\- Google Gemini API



\## Setup Instructions



\### 1. Navigate to the backend directory



```bash

cd backend

```



\### 2. Create and activate a virtual environment



\*\*Windows:\*\*

```cmd

python -m venv .venv

.venv\\Scripts\\activate

```



\### 3. Install dependencies



```bash

pip install -r requirements.txt

```



\### 4. Configure environment variables



Create a `.env` file using `.env.example` as a reference.



Add your Gemini API key:



```env

GEMINI\_API\_KEY=your\_gemini\_api\_key\_here

```



Configure other application settings as required.



\### 5. Start the API server



```bash

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

```



\## API Documentation



Once the server is running, access:



\- Swagger UI: http://localhost:8000/docs

\- ReDoc: http://localhost:8000/redoc



\## Database



The application uses SQLite with SQLAlchemy. The local database is created automatically during application startup.



The database file is excluded from version control.



\## Forecasting Models



The production forecasting service uses exported Random Forest model artifacts.



Place the following files inside `backend/models/`:



\- `wattwise\_daily\_model.pkl`

\- `wattwise\_daily\_features.pkl`

\- `wattwise\_halfhourly\_model.pkl`

\- `wattwise\_halfhourly\_features.pkl`



These artifacts are required for the corresponding forecasting endpoints.



\## Important Notes



\- Import the required meter-reading history before requesting forecasts.

\- Daily forecasting requires at least 14 days of continuous history.

\- Half-hourly forecasting requires at least 7 days of continuous readings.

\- Forecasts are estimates, not guaranteed future consumption.



