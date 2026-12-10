FROM python:3.12.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app/sqlite-revenue
COPY workspace/ ./
RUN python3 create_db.py input/source.json input/orders.sqlite
