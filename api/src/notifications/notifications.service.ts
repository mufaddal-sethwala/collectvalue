import { Injectable } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';

export interface ValuationNotification {
  itemId: string;
  itemName: string;
  previousValue: number | null;
  newValue: number;
  changePercent: number | null;
  confidence: number;
}

export interface PriceAlertNotification {
  itemId: string;
  itemName: string;
  currentValue: number;
  alertType: 'above' | 'below';
  threshold: number;
}

export interface MatchNotification {
  matchId: string;
  itemId: string;
  itemName: string;
  marketProductName: string;
  similarityScore: number;
}

@Injectable()
export class NotificationsService {
  constructor(private gateway: NotificationsGateway) {}

  notifyValuationUpdate(userId: string, data: ValuationNotification) {
    this.gateway.sendToUser(userId, 'valuation:updated', data);
    this.gateway.sendToItem(data.itemId, 'valuation:updated', data);
  }

  notifyPriceAlert(userId: string, data: PriceAlertNotification) {
    this.gateway.sendToUser(userId, 'price:alert', data);
  }

  notifyNewMatch(data: MatchNotification) {
    // Notify admins about new matches requiring review
    this.gateway.broadcast('match:new', data);
  }

  notifyMatchReviewed(data: { matchId: string; status: string; itemId: string }) {
    this.gateway.sendToItem(data.itemId, 'match:reviewed', data);
  }

  notifyJobStatus(data: { jobId: string; status: string; progress?: number }) {
    this.gateway.broadcast('job:status', data);
  }
}
