#!/bin/bash
cd /hotelGuard-AI || exit 1

echo "HotelGuard Live Simulator Started"

while true; do
    echo "Sending normal traffic: $(date)"
    bash test-normal.sh
    sleep 5
done
