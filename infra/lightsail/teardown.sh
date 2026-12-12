#!/bin/bash
# Deletes the SkillPilot Lightsail instance and its static IP (stops all charges).
set -x
aws lightsail release-static-ip --region us-east-1 --static-ip-name skillpilot-ip
aws lightsail delete-instance --region us-east-1 --instance-name skillpilot
