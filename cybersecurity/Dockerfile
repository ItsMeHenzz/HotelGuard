FROM python:3.12-slim

WORKDIR /app/cybersecurity

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

COPY config.py .
COPY api_client.py .
COPY detector.py .
COPY worker.py .

CMD ["python", "worker.py"]
