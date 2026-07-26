import { eventRepository } from '../repositories/eventRepository';
import { alertService } from './alertService';
import { IDetectionDocument } from '../interfaces/models.interface';
import { logger } from '../utils/logger';

export interface EvaluatedEvent {
  eventType:
    | 'abandoned_object'
    | 'running'
    | 'fighting'
    | 'crowd_gathering'
    | 'loitering'
    | 'restricted_entry'
    | 'wrong_direction'
    | 'vehicle_intrusion'
    | 'long_stay'
    | 'suspicious_behaviour';
  riskScore: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  priority: number;
  title: string;
  description: string;
}

export class EventEngine {
  /**
   * Evaluates a detection document against surveillance anomaly rules.
   */
  public evaluateDetection(doc: IDetectionDocument): EvaluatedEvent[] {
    const events: EvaluatedEvent[] = [];

    const behaviour = (doc.behaviour || '').toLowerCase();
    const movement = (doc.movement || '').toLowerCase();
    const description = (doc.description || '').toLowerCase();
    const sceneSummary = (doc.sceneSummary || '').toLowerCase();
    const tags = (doc.tags || []).map((t) => t.toLowerCase());
    const objects = (doc.objects || []).map((o) => o.toLowerCase());
    const vehicles = (doc.vehicles || []).map((v) => v.toLowerCase());
    const crowdSize = (doc.crowdSize || '').toLowerCase();
    const peopleCount = doc.peopleCount || 1;
    const textBlob = `${description} ${sceneSummary} ${tags.join(' ')} ${behaviour} ${movement}`;

    // 1. Abandoned Object Detection
    const hasBag = objects.some((o) => o.includes('bag') || o.includes('backpack') || o.includes('parcel') || o.includes('box'));
    if (hasBag && (textBlob.includes('abandoned') || textBlob.includes('unattended') || textBlob.includes('leaving bag') || textBlob.includes('loitering near gate'))) {
      events.push({
        eventType: 'abandoned_object',
        riskScore: 90,
        severity: 'high',
        priority: 1,
        title: `ABANDONED OBJECT DETECTED (${doc.cameraName})`,
        description: `Unattended item detected on camera field: ${doc.description}`,
      });
    }

    // 2. Fighting / Aggressive Physical Anomaly
    if (textBlob.includes('fighting') || textBlob.includes('brawling') || textBlob.includes('aggressive') || textBlob.includes('assault')) {
      events.push({
        eventType: 'fighting',
        riskScore: 98,
        severity: 'critical',
        priority: 1,
        title: `CRITICAL PHYSICAL ALTERCATION (${doc.cameraName})`,
        description: `Aggressive physical incident detected: ${doc.description}`,
      });
    }

    // 3. Running / Rapid Fleeing Anomaly
    if (behaviour.includes('running') || movement.includes('running') || textBlob.includes('sprinting') || textBlob.includes('fleeing')) {
      events.push({
        eventType: 'running',
        riskScore: 78,
        severity: 'medium',
        priority: 2,
        title: `RAPID MOVEMENT / RUNNING DETECTED (${doc.cameraName})`,
        description: `Subject observed moving at high speed: ${doc.description}`,
      });
    }

    // 4. Crowd Gathering Anomaly
    if (crowdSize === 'crowd' || peopleCount >= 4 || textBlob.includes('crowd gathering') || textBlob.includes('group gathering')) {
      events.push({
        eventType: 'crowd_gathering',
        riskScore: 82,
        severity: 'high',
        priority: 2,
        title: `CROWD GATHERING DETECTED (${doc.cameraName})`,
        description: `High density group accumulation detected (${peopleCount} individuals): ${doc.description}`,
      });
    }

    // 5. Loitering Anomaly
    if (behaviour.includes('loitering') || textBlob.includes('lingering') || textBlob.includes('loitering near gate')) {
      events.push({
        eventType: 'loitering',
        riskScore: 72,
        severity: 'medium',
        priority: 3,
        title: `SUSPICIOUS LOITERING DETECTED (${doc.cameraName})`,
        description: `Subject loitering in surveillance zone: ${doc.description}`,
      });
    }

    // 6. Restricted Area Entry / Perimeter Breach
    if (movement.includes('entering west gate') || textBlob.includes('restricted') || textBlob.includes('gate breach') || textBlob.includes('perimeter breach')) {
      events.push({
        eventType: 'restricted_entry',
        riskScore: 95,
        severity: 'critical',
        priority: 1,
        title: `RESTRICTED PERIMETER ENTRY (${doc.cameraName})`,
        description: `Unauthorized entry into restricted zone: ${doc.description}`,
      });
    }

    // 7. Wrong Direction Movement Anomaly
    if (movement.includes('wrong direction') || textBlob.includes('counter flow') || textBlob.includes('wrong way')) {
      events.push({
        eventType: 'wrong_direction',
        riskScore: 68,
        severity: 'medium',
        priority: 3,
        title: `WRONG DIRECTION MOVEMENT (${doc.cameraName})`,
        description: `Counter-flow movement pattern detected: ${doc.description}`,
      });
    }

    // 8. Vehicle Intrusion Anomaly
    if (vehicles.length > 0 && (textBlob.includes('delivery van') || textBlob.includes('pedestrian') || textBlob.includes('restricted zone'))) {
      events.push({
        eventType: 'vehicle_intrusion',
        riskScore: 85,
        severity: 'high',
        priority: 2,
        title: `VEHICLE INTRUSION DETECTED (${doc.cameraName})`,
        description: `Vehicle (${vehicles.join(', ')}) detected in restricted sector: ${doc.description}`,
      });
    }

    // 9. Long Stay Anomaly
    if (doc.timestamp >= 10 && (behaviour.includes('stationary') || textBlob.includes('dwelling') || textBlob.includes('loitering'))) {
      events.push({
        eventType: 'long_stay',
        riskScore: 65,
        severity: 'low',
        priority: 4,
        title: `EXCESSIVE DWELL TIME (${doc.cameraName})`,
        description: `Extended stay recorded (at ${doc.formattedTime}): ${doc.description}`,
      });
    }

    // 10. Suspicious Behaviour Anomaly
    if (doc.riskLevel === 'high' || doc.riskLevel === 'critical' || tags.includes('suspect') || behaviour.includes('suspicious')) {
      events.push({
        eventType: 'suspicious_behaviour',
        riskScore: 88,
        severity: 'high',
        priority: 2,
        title: `SUSPICIOUS BEHAVIOUR PATTERN (${doc.cameraName})`,
        description: `Suspicious activity flagged by AI Engine: ${doc.description}`,
      });
    }

    return events;
  }

  /**
   * Evaluates detections, persists security events to database, and dispatches Socket.IO alerts.
   */
  public async evaluateAndDispatchEvents(createdDocs: IDetectionDocument[], videoId: string, cameraId: string): Promise<void> {
    if (createdDocs.length === 0) return;

    logger.info({ count: createdDocs.length, videoId }, 'Evaluating surveillance detections through Event Engine rules');

    const eventBatch: Array<{
      detectionId: string;
      videoId: string;
      cameraId: string;
      cameraName: string;
      eventType: string;
      riskScore: number;
      severity: 'low' | 'medium' | 'high' | 'critical';
      priority: number;
      title: string;
      description: string;
      timestamp: number;
      metadata?: Record<string, any>;
    }> = [];

    for (const doc of createdDocs) {
      const evaluated = this.evaluateDetection(doc);

      for (const ev of evaluated) {
        eventBatch.push({
          detectionId: doc._id.toString(),
          videoId,
          cameraId,
          cameraName: doc.cameraName,
          eventType: ev.eventType,
          riskScore: ev.riskScore,
          severity: ev.severity,
          priority: ev.priority,
          title: ev.title,
          description: ev.description,
          timestamp: doc.timestamp,
          metadata: {
            confidence: doc.confidence,
            formattedTime: doc.formattedTime,
            frameUrl: doc.frameUrl,
          },
        });

        // Dispatch Priority Socket.IO Alerts
        if (ev.severity === 'critical' || ev.severity === 'high') {
          alertService.sendCriticalAlert(ev.title, ev.description, {
            cameraId,
            metadata: {
              detectionId: doc._id.toString(),
              videoId,
              eventType: ev.eventType,
              riskScore: ev.riskScore,
            },
          });
        } else if (ev.severity === 'medium') {
          alertService.sendWarningAlert(ev.title, ev.description, {
            cameraId,
            metadata: {
              detectionId: doc._id.toString(),
              videoId,
              eventType: ev.eventType,
            },
          });
        } else {
          alertService.sendInfoAlert(ev.title, ev.description, {
            cameraId,
            metadata: {
              detectionId: doc._id.toString(),
              videoId,
            },
          });
        }
      }
    }

    if (eventBatch.length > 0) {
      await eventRepository.insertMany(eventBatch);
      logger.info({ eventCount: eventBatch.length }, 'Persisted security anomaly events to Event Repository');
    }
  }
}

export const eventEngine = new EventEngine();
