#!/bin/bash
# Deletes the UstaadAI Lightsail instance and its static IP (stops all charges).
set -x
aws lightsail release-static-ip --region us-east-1 --static-ip-name ustaadai-ip
aws lightsail delete-instance --region us-east-1 --instance-name ustaadai
