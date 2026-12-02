FROM python:3.12.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app/procurement
COPY workspace/ /app/procurement/
RUN python3 export.py --input fixtures --plans proposal,approval,supplier --output out
