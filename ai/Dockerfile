FROM python:3.12-slim

WORKDIR /app/ai

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY config.py .
COPY api_client.py .
COPY data_adapter.py .
COPY worker.py .
COPY isolation_forest.joblib .

CMD ["python", "worker.py"]
