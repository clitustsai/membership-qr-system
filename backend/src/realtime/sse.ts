import { Response } from 'express';

interface SSEClient {
  id: string;
  res: Response;
  channel: string;
}

class SSEBroker {
  private clients: Map<string, SSEClient> = new Map();

  addClient(clientId: string, channel: string, res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    // Initial ping
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', channel, timestamp: new Date().toISOString() })}\n\n`);

    this.clients.set(clientId, { id: clientId, channel, res });
    // Keep alive heartbeat every 25 seconds
    const interval = setInterval(() => {
      if (this.clients.has(clientId)) {
        res.write(`: heartbeat\n\n`);
      } else {
        clearInterval(interval);
      }
    }, 25000);

    res.on('close', () => {
      clearInterval(interval);
      this.clients.delete(clientId);
    });
  }

  broadcastToChannel(channel: string, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      if (client.channel === channel) {
        try {
          client.res.write(payload);
        } catch {
          this.clients.delete(id);
        }
      }
    }
  }

  emitTopupSuccess(orderCode: string, orderData: any) {
    this.broadcastToChannel(`topup_${orderCode}`, 'TOPUP_SUCCESS', orderData);
  }

  emitPaymentStatus(intentCode: string, paymentData: any) {
    this.broadcastToChannel(`payment_${intentCode}`, 'PAYMENT_UPDATE', paymentData);
  }

  emitMemberPaymentPrompt(userId: string, intentData: any) {
    this.broadcastToChannel(`member_${userId}`, 'PAYMENT_PROMPT', intentData);
  }
}

export const sseBroker = new SSEBroker();
