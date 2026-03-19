import { blink } from './blink';

const SEED_KEY = '@mpesa_seeded_v1';

const DEMO_PAYMENTS = [
    {
        transactionId: 'RLB71H2OP2',
        amount: 80000,
        payerName: 'JOHN KAMAU',
        payerPhone: '+254712345678',
        accountReference: 'SHOP001',
        rawSms:
            'RLB71H2OP2 confirmed. on 15/3/26 at 10:26 AM Ksh80,000.00 received from JOHN KAMAU 0712345678 on behalf of account SHOP001. New M-PESA balance is Ksh100,000.00.',
        daysAgo: 0,
        hour: 10,
    },
    {
        transactionId: 'QGH83K5LM1',
        amount: 1500,
        payerName: 'MARY WANJIKU',
        payerPhone: '+254723456789',
        rawSms:
            'QGH83K5LM1 confirmed. Ksh1,500.00 received from MARY WANJIKU 0723456789 on 16/3/26 at 2:30 PM.',
        daysAgo: 1,
        hour: 14,
    },
    {
        transactionId: 'PFJ94N7KO2',
        amount: 500,
        payerName: 'JAMES MWANGI',
        payerPhone: '+254734567890',
        rawSms:
            'PFJ94N7KO2 confirmed. Ksh500.00 received from JAMES MWANGI 0734567890 on 17/3/26 at 9:15 AM.',
        daysAgo: 2,
        hour: 9,
    },
    {
        transactionId: 'TWX12B8QR3',
        amount: 25000,
        payerName: 'ALICE NJERI',
        payerPhone: '+254745678901',
        rawSms:
            'TWX12B8QR3 confirmed. Ksh25,000.00 received from ALICE NJERI 0745678901 on 18/3/26 at 4:45 PM.',
        daysAgo: 5,
        hour: 16,
    },
    {
        transactionId: 'NKS56C3VT4',
        amount: 750,
        payerName: 'PETER OCHIENG',
        payerPhone: '+254756789012',
        rawSms:
            'NKS56C3VT4 confirmed. Ksh750.00 received from PETER OCHIENG 0756789012 on 19/3/26 at 7:00 AM.',
        daysAgo: 7,
        hour: 7,
    },
    {
        transactionId: 'MHZ78D4WS5',
        amount: 12000,
        payerName: 'GRACE ACHIENG',
        payerPhone: '+254767890123',
        rawSms: 'MHZ78D4WS5 confirmed. Ksh12,000.00 received from GRACE ACHIENG 0767890123.',
        daysAgo: 10,
        hour: 11,
    },
    {
        transactionId: 'BYQ91E6XT6',
        amount: 3500,
        payerName: 'DAVID KIPCHOGE',
        payerPhone: '+254778901234',
        rawSms: 'BYQ91E6XT6 confirmed. Ksh3,500.00 received from DAVID KIPCHOGE 0778901234.',
        daysAgo: 14,
        hour: 15,
    },
    {
        transactionId: 'CFR34F9YU7',
        amount: 8800,
        payerName: 'SARAH MUTUA',
        payerPhone: '+254789012345',
        rawSms: 'CFR34F9YU7 confirmed. Ksh8,800.00 received from SARAH MUTUA 0789012345.',
        daysAgo: 18,
        hour: 13,
    },
    {
        transactionId: 'LPV57G2ZV8',
        amount: 2200,
        payerName: 'JOHN KAMAU',
        payerPhone: '+254712345678',
        rawSms: 'LPV57G2ZV8 confirmed. Ksh2,200.00 received from JOHN KAMAU 0712345678.',
        daysAgo: 22,
        hour: 9,
    },
    {
        transactionId: 'WDT80H5AW9',
        amount: 55000,
        payerName: 'MICHAEL OTIENO',
        payerPhone: '+254790123456',
        rawSms: 'WDT80H5AW9 confirmed. Ksh55,000.00 received from MICHAEL OTIENO 0790123456.',
        daysAgo: 28,
        hour: 17,
    },
];

export async function seedDemoData(userId: string) {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;

    const seeded = await AsyncStorage.getItem(SEED_KEY + '_' + userId);
    if (seeded) return; // Already seeded

    const now = new Date();

    for (const demo of DEMO_PAYMENTS) {
        const paymentDate = new Date(now);
        paymentDate.setDate(paymentDate.getDate() - demo.daysAgo);
        paymentDate.setHours(demo.hour, 0, 0, 0);

        try {
            // Check if exists
            const exists = await blink.db.payments.list({
                where: { transactionId: demo.transactionId },
                limit: 1,
            });
            if (exists.length > 0) continue;

            await blink.db.payments.create({
                id: `pay_seed_${demo.transactionId.toLowerCase()}`,
                userId,
                transactionId: demo.transactionId,
                amount: demo.amount,
                payerName: demo.payerName,
                payerPhone: demo.payerPhone,
                accountReference: demo.accountReference || '',
                timestamp: paymentDate.toISOString(),
                rawSms: demo.rawSms,
                status: 'completed',
                synced: 1,
            });
        } catch (e) {
            // ignore duplicates
        }
    }

    await AsyncStorage.setItem(SEED_KEY + '_' + userId, 'true');
}
