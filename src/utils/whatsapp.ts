import { Contract, Payment, Student, SessionEvaluation } from '../types';
import { formatCurrency } from './formatters';

export function cleanWhatsAppPhone(phone?: string | null): string {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string | undefined | null, message: string): string | null {
  const digits = cleanWhatsAppPhone(phone);
  if (!digits || digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildContractReminderMessage(params: {
  centerName: string;
  student: Student;
  contract: Contract;
  remainingSessions: number;
  remainingAmount: number;
  currency: string;
}): string {
  const { centerName, student, contract, remainingSessions, remainingAmount, currency } = params;
  const legacyParent = (student as Student & { parent?: { name?: string } }).parent;
  const parentName = legacyParent?.name || student.parentName || 'ولي الأمر الكريم';
  const lines = [
    `السلام عليكم ورحمة الله وبركاته،`,
    `الأستاذ/ة ${parentName} المحترم/ة،`,
    ``,
    `نحيطكم علماً من *${centerName}* بمتابعة باقة الطالب/ة *${student.name}* (عقد رقم: ${contract.contractNumber}):`,
    `• الحصص المتبقية: *${remainingSessions}* من أصل ${contract.totalSessions} حصة`,
  ];

  if (contract.endDate) {
    lines.push(`• تاريخ انتهاء الباقة: ${contract.endDate}`);
  }
  if (remainingAmount > 0) {
    lines.push(`• المتبقي المالي: ${formatCurrency(remainingAmount, currency)}`);
  }

  lines.push(
    ``,
    remainingSessions <= 3
      ? `ننصح بالمبادرة بتجديد الباقة لضمان استمرار جدول الحصص دون انقطاع. يسعدنا تواصلكم معنا في أي وقت.`
      : `شكراً لتعاونكم وثقتكم بنا.`
  );

  return lines.join('\n');
}

export function buildPaymentReceiptMessage(params: {
  centerName: string;
  student: Student;
  payment: Payment;
  contractNumber?: string;
  currency: string;
}): string {
  const { centerName, student, payment, contractNumber, currency } = params;
  const methodLabel =
    payment.paymentMethod === 'cash'
      ? 'نقداً'
      : payment.paymentMethod === 'bank_transfer'
        ? 'تحويل بنكي / إنستاباي'
        : payment.paymentMethod === 'card'
          ? 'بطاقة ائتمان'
          : 'أخرى';

  return [
    `السلام عليكم ورحمة الله وبركاته،`,
    `تم استلام دفعة مالية بنجاح من *${centerName}* ✅`,
    ``,
    `• رقم الإيصال: *${payment.receiptNumber}*`,
    `• الطالب/ة: *${student.name}*`,
    `• المبلغ المستلم: *${formatCurrency(payment.amount, currency)}*`,
    `• طريقة السداد: ${methodLabel}`,
    `• التاريخ: ${payment.date}`,
    contractNumber ? `• رقم العقد: ${contractNumber}` : '',
    payment.notes ? `• ملاحظات: ${payment.notes}` : '',
    ``,
    `شكراً لثقتكم المستمرة في ${centerName}.`
  ]
    .filter(line => line !== '')
    .join('\n');
}

export function buildParentSummaryMessage(params: {
  centerName: string;
  student: Student;
  attendanceRate: number;
  remainingSessions: number;
  outstandingBalance: number;
  currency: string;
  latestEvaluation?: SessionEvaluation | null;
}): string {
  const {
    centerName,
    student,
    attendanceRate,
    remainingSessions,
    outstandingBalance,
    currency,
    latestEvaluation
  } = params;

  const levelMap: Record<string, string> = {
    excellent: 'ممتاز ⭐',
    good: 'جيد 👍',
    needs_improvement: 'يحتاج متابعة ⚠️'
  };
  const hwMap: Record<string, string> = {
    completed: 'مكتمل ✅',
    incomplete: 'غير مكتمل ❌',
    none: 'لا يوجد واجب'
  };

  const lines = [
    `السلام عليكم ورحمة الله وبركاته،`,
    `ملخص متابعة الطالب/ة *${student.name}* (${student.code}) من *${centerName}*:`,
    ``,
    `• نسبة الحضور: *${attendanceRate}%*`,
    `• الحصص المتبقية: *${remainingSessions}* حصة`,
    outstandingBalance > 0
      ? `• الرصيد المتبقي: *${formatCurrency(outstandingBalance, currency)}*`
      : `• الرصيد المالي: مسدد بالكامل ✅`
  ];

  if (latestEvaluation) {
    lines.push(
      ``,
      `*آخر تقييم حصة (${latestEvaluation.date}):*`,
      `• المستوى: ${levelMap[latestEvaluation.level] || latestEvaluation.level}`,
      `• التفاعل: ${latestEvaluation.participationScore}/5`,
      `• الواجب: ${hwMap[latestEvaluation.homeworkStatus] || latestEvaluation.homeworkStatus}`,
      latestEvaluation.notes ? `• ملاحظات المدرس: ${latestEvaluation.notes}` : ''
    );
  }

  lines.push(``, `مع خالص التحية، إدارة ${centerName}.`);
  return lines.filter(line => line !== '').join('\n');
}
