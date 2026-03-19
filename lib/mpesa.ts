import type { ParsedMpesaPayment } from '@/types';

/**
 * Parses M-Pesa SMS messages using regex to extract payment details.
 * Handles multiple M-Pesa SMS formats:
 * 1. C2B: "ABC123XY confirmed. Ksh1,500.00 received from JOHN DOE 0712345678..."
 * 2. Paybill: "ABC123XY confirmed. on 12/3/24 at 2:30 PM Ksh1,500.00 received from JOHN DOE..."
 * 3. Buy goods: standard format
 */
export function parseMpesaSms(smsBody: string): ParsedMpesaPayment | null {
    if (!smsBody) return null;

    // Normalize whitespace
    const normalized = smsBody.trim().replace(/\s+/g, ' ');

    // Pattern 1: Standard M-Pesa confirmation
    // "ABC123XY confirmed. Ksh1,500.00 received from JOHN DOE 0712345678 on 12/3/24..."
    const pattern1 =
        /^([A-Z0-9]{10})\s+confirmed\.\s+Ksh([\d,]+\.?\d*)\s+received\s+from\s+([A-Z ]+?)\s+(\+?254\d{9}|\d{10}|\d{9})\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\s+at\s+([\d:]+\s*[AP]M)/i;

    // Pattern 2: Paybill / Till payment
    // "ABC123XY confirmed on 12/3/24 at 2:30 PM Ksh1,500.00 received from JOHN DOE 0712345678..."
    const pattern2 =
        /^([A-Z0-9]{10})\s+confirmed\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\s+at\s+([\d:]+\s*[AP]M)\s+Ksh([\d,]+\.?\d*)\s+received\s+from\s+([A-Z ]+?)\s+(\+?254\d{9}|\d{10}|\d{9})/i;

    // Pattern 3: With account reference
    // "ABC123XY confirmed. Ksh500.00 paid to STORE NAME. JOHN DOE 0712345678 sent..."
    const pattern3 =
        /^([A-Z0-9]{10})\s+confirmed\.\s+Ksh([\d,]+\.?\d*)\s+paid\s+to\s+([A-Z0-9 ]+?)\.\s*([A-Z ]+?)\s+(\+?254\d{9}|\d{10}|\d{9})\s+sent/i;

    // Pattern 4: Short paybill format
    // "RLB71H2OP2 confirmed. on 3/12/24 at 10:26 AM Ksh80,000.00 received from JOHN DOE 0712345678..."
    const pattern4 =
        /^([A-Z0-9]{10})\s+confirmed\.\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\s+at\s+([\d:]+\s*[AP]M)\s+Ksh([\d,]+\.?\d*)\s+received\s+from\s+([A-Z ]+?)\s+(\+?254\d{9}|\d{10}|\d{9})/i;

    let match: RegExpMatchArray | null = null;
    let result: ParsedMpesaPayment | null = null;

    if ((match = normalized.match(pattern4))) {
        const amountStr = match[4].replace(/,/g, '');
        result = {
            transactionId: match[1].toUpperCase(),
            amount: parseFloat(amountStr),
            payerName: match[5].trim(),
            payerPhone: normalizePhone(match[6]),
            timestamp: parseDate(match[2], match[3]),
            rawSms: smsBody,
        };
    } else if ((match = normalized.match(pattern1))) {
        const amountStr = match[2].replace(/,/g, '');
        result = {
            transactionId: match[1].toUpperCase(),
            amount: parseFloat(amountStr),
            payerName: match[3].trim(),
            payerPhone: normalizePhone(match[4]),
            timestamp: parseDate(match[5], match[6]),
            rawSms: smsBody,
        };
    } else if ((match = normalized.match(pattern2))) {
        const amountStr = match[4].replace(/,/g, '');
        result = {
            transactionId: match[1].toUpperCase(),
            amount: parseFloat(amountStr),
            payerName: match[5].trim(),
            payerPhone: normalizePhone(match[6]),
            timestamp: parseDate(match[2], match[3]),
            rawSms: smsBody,
        };
    } else if ((match = normalized.match(pattern3))) {
        const amountStr = match[2].replace(/,/g, '');
        result = {
            transactionId: match[1].toUpperCase(),
            amount: parseFloat(amountStr),
            payerName: match[4].trim(),
            payerPhone: normalizePhone(match[5]),
            accountReference: match[3].trim(),
            timestamp: new Date().toISOString(),
            rawSms: smsBody,
        };
    }

    // Validate result
    if (result && result.amount > 0 && result.transactionId.length >= 8) {
        return result;
    }

    return null;
}

function normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('254')) return '+' + digits;
    if (digits.startsWith('0') && digits.length === 10) return '+254' + digits.substring(1);
    if (digits.length === 9) return '+254' + digits;
    return phone;
}

function parseDate(dateStr: string, timeStr: string): string {
    try {
        // Date format: D/M/YY or D/M/YYYY
        const dateParts = dateStr.split('/');
        const day = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]) - 1;
        const year = parseInt(dateParts[2]);
        const fullYear = year < 100 ? 2000 + year : year;

        // Time format: H:MM AM/PM
        const timeMatch = timeStr.match(/(\d+):(\d+)\s*([AP]M)/i);
        if (!timeMatch) return new Date().toISOString();

        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const meridiem = timeMatch[3].toUpperCase();

        if (meridiem === 'PM' && hours !== 12) hours += 12;
        if (meridiem === 'AM' && hours === 12) hours = 0;

        const date = new Date(fullYear, month, day, hours, minutes, 0);
        return date.toISOString();
    } catch {
        return new Date().toISOString();
    }
}

export function formatAmount(amount: number): string {
    return `KSh ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(isoString: string): string {
    try {
        const date = new Date(isoString);
        return date.toLocaleDateString('en-KE', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return isoString;
    }
}

export function formatTime(isoString: string): string {
    try {
        const date = new Date(isoString);
        return date.toLocaleTimeString('en-KE', {
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return '';
    }
}
