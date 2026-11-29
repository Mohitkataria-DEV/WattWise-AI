\# WattWise AI ⚡

\### AI-Powered Household Energy Monitoring and Optimization System



WattWise AI is an intelligent household energy monitoring and optimization platform designed to help users understand electricity consumption, analyze usage patterns, forecast future demand, and make informed energy-saving decisions.



The platform combines data analytics, machine learning, and Retrieval-Augmented Generation (RAG) to provide energy insights through an interactive dashboard and an AI-powered assistant.



\## Key Features



\- \*\*Energy Dashboard:\*\* Visualize household electricity consumption and key usage metrics.

\- \*\*Appliance-Level Monitoring:\*\* Estimate energy consumption and electricity costs for individual appliances using rated power, operating hours, and quantity.

\- \*\*Energy Forecasting:\*\* Generate daily and half-hourly consumption forecasts using trained Random Forest models.

\- \*\*AI Energy Assistant:\*\* Ask energy-related questions through a Gemini-powered conversational interface.

\- \*\*RAG-Based Knowledge Retrieval:\*\* Retrieve relevant information from a curated collection of 12 energy knowledge documents before generating assistant responses.

\- \*\*Energy-Saving Recommendations:\*\* Receive recommendations based on household consumption patterns.

\- \*\*Meter Data Import:\*\* Import electricity consumption data for analysis and forecasting.



\## Technology Stack



| Component | Technologies |

|---|---|

| Frontend | React 19, Vite |

| Backend | Python, FastAPI |

| Database | SQLite, SQLAlchemy |

| Machine Learning | Scikit-learn, Pandas, NumPy |

| Model Serialization | Joblib |

| Generative AI | Google Gemini API |

| Embeddings | Gemini Embedding |

| RAG | Custom Retrieval-Augmented Generation engine |

| Visualization | Recharts |



\## System Architecture



```text

&#x20;                USER

&#x20;                  |

&#x20;                  v

&#x20;         React Frontend

&#x20;            (Vite)

&#x20;                  |

&#x20;             REST API

&#x20;                  |

&#x20;                  v

&#x20;         FastAPI Backend

&#x20;                  |

&#x20;      +-----------+-----------+

&#x20;      |           |           |

&#x20;      v           v           v

&#x20;  SQLite DB   ML Forecast   AI Assistant

&#x20;                 Models         |

&#x20;                               v

&#x20;                        Gemini Embeddings

&#x20;                               |

&#x20;                               v

&#x20;                        Knowledge Retrieval

&#x20;                               |

&#x20;                               v

&#x20;                        Gemini Response

```



\## Project Structure



```text

WattWise\_AI/

|

|-- backend/

|   |-- app/

|   |   |-- api/

|   |   |-- core/

|   |   |-- extensions/

|   |   |   |-- assistant/

|   |   |   |-- cv/

|   |   |-- models/

|   |   |-- schemas/

|   |   |-- services/

|   |

|   |-- models/

|   |-- data/

|   |-- requirements.txt

|   |-- .env.example

|   |-- README.md

|

|-- frontend/

|   |-- src/

|   |-- public/

|   |-- package.json

|   |-- .env.example

|

|-- smart-meters.ipynb

|-- .gitignore

|-- README.md

```



\## Getting Started



\### Prerequisites



\- Python 3.10 or later

\- Node.js and npm

\- Google Gemini API key



\### 1. Clone the Repository



```bash

git clone https://github.com/YOUR\_USERNAME/WattWise-AI.git

cd WattWise-AI

```



\### 2. Backend Setup



```cmd

cd backend

python -m venv .venv

.venv\\Scripts\\activate

pip install -r requirements.txt

```



Create a `.env` file using `.env.example` as a reference and configure your Gemini API key and application settings.



```env

GEMINI\_API\_KEY=your\_gemini\_api\_key\_here

```



Ensure the required forecasting model artifacts are present in `backend/models/`.



Start the backend:



```bash

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

```



Backend API documentation:



\- http://localhost:8000/docs



\### 3. Frontend Setup



Open another terminal:



```cmd

cd frontend

npm install

```



Create a `.env` file using `.env.example` as a reference.



Start the frontend:



```bash

npm run dev

```



Open the local URL displayed by Vite, usually:



http://localhost:5173



\## Forecasting Models



WattWise AI uses trained Random Forest models for:



\- Daily electricity consumption forecasting.

\- Half-hourly electricity consumption forecasting.



The forecasting service uses historical meter readings and lag-based features to generate predictions.



\*\*Data requirements:\*\*

\- Daily forecasting requires at least 14 days of continuous historical readings.

\- Half-hourly forecasting requires at least 7 days of continuous readings.



Forecasts are estimates. The half-hourly model was trained on a sample of 100 London households, and its generalization to arbitrary new households has not been established.



\## Appliance-Level Energy Estimation



Appliance-level consumption is estimated using:



\*\*Energy (kWh) = Rated Power (W) × Usage Hours × Quantity ÷ 1000\*\*



Estimated consumption and costs are calculated using appliance details and the configured electricity tariff.



These are calculated estimates, not individually measured appliance readings. A household smart meter generally provides aggregate household consumption rather than direct measurements for each appliance.



\## AI Assistant and RAG



The AI assistant uses a custom Retrieval-Augmented Generation pipeline.



1\. User submits an energy-related question.

2\. The backend generates a query embedding using Gemini.

3\. The query is compared with embeddings of the curated knowledge documents.

4\. Relevant context is retrieved.

5\. The Gemini model generates a response using the retrieved context.



This approach helps ground responses in the project's energy knowledge base.



\## Current Limitations



\- Forecast accuracy depends on the quality and continuity of imported historical readings.

\- The forecasting models were trained using London Smart Meter datasets; their performance on other regions and households requires further validation.

\- Appliance-level consumption is estimated rather than directly measured.

\- The AI assistant requires a valid Gemini API key.

\- Forecast outputs are predictions, not guaranteed future electricity consumption.



\## Future Enhancements



\- Integration with real-time smart meter data.

\- Improved forecasting models and validation across diverse households.

\- More personalized energy optimization recommendations.

\- Enhanced appliance-level monitoring and analytics.

\- Further improvements to the RAG knowledge base and retrieval quality.



\## Author



\*\*Mohit Kataria\*\*



B.Tech – Computer Science and Artificial Intelligence



GitHub:GitHub:\[Mohitkataria-DEV](https://github.com/Mohitkataria-DEV)



\---



\*WattWise AI — Understand Your Energy. Optimize Your Consumption.\*



