export interface Payment {
    id: string;
    transactionId: string;
    amount: number;
    payerName: string;
    payerPhone: string;
    accountReference?: string;
    timestamp: string;
    rawSms?: string;
    status: 'completed' | 'pending' | 'failed';
    synced: number;
    serverId?: string;
    createdAt: string;
    userId: string;
}

export interface NotificationRecipient {
    id: string;
    phoneNumber: string;
    name?: string;
    isActive: number;
    createdAt: string;
    userId: string;
}

export interface AppSettings {
    id: string;
    userId: string;
    mode: 'server' | 'client';
    serverPhone?: string;
    kindeUserId?: string;
    kindeEmail?: string;
    kindeName?: string;
    notifyViaSms: number;
    notifyViaPush: number;
    createdAt: string;
    updatedAt: string;
}

export interface ParsedMpesaPayment {
    transactionId: string;
    amount: number;
    payerName: string;
    payerPhone: string;
    accountReference?: string;
    timestamp: string;
    rawSms: string;
}
