import PDFDocument from "pdfkit";
import type { Response } from "express";
import type { Payment } from "@shared/schema";
import type { IPayment } from "../models/Payment";

export const generatePaymentReceipt = async (
  payment: IPayment & { studentId: any },
  res: Response
): Promise<void> => {
  try {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${payment.receiptNumber}.pdf"`);
    
    // Pipe the PDF to the response
    doc.pipe(res);

    // Add Arabic font support (using built-in fonts for simplicity)
    doc.font('Helvetica-Bold');

    // Header
    doc.fontSize(20)
       .text('Association of Algerian Muslim Scholars', 50, 50, { align: 'center' })
       .fontSize(16)
       .text('جمعية علماء المسلمين الجزائريين - قصر الأبطال', 50, 80, { align: 'center' });

    // Receipt title
    doc.fontSize(18)
       .text('Payment Receipt / إيصال دفع', 50, 130, { align: 'center' });

    // Receipt details
    const startY = 180;
    doc.fontSize(12).font('Helvetica');
    
    // Receipt number
    doc.text(`Receipt Number: ${payment.receiptNumber}`, 50, startY)
       .text(`رقم الإيصال: ${payment.receiptNumber}`, 300, startY);

    // Date
    doc.text(`Date: ${payment.date}`, 50, startY + 30)
       .text(`التاريخ: ${payment.date}`, 300, startY + 30);

    // Student info
    doc.text(`Student: ${payment.studentId.firstName} ${payment.studentId.lastName}`, 50, startY + 60)
       .text(`الطالب: ${payment.studentId.firstName} ${payment.studentId.lastName}`, 300, startY + 60);

    doc.text(`Student ID: ${payment.studentId.studentId}`, 50, startY + 90)
       .text(`رقم الطالب: ${payment.studentId.studentId}`, 300, startY + 90);

    // Payment details
    doc.text(`Amount: ${payment.amount.toLocaleString()} DZD`, 50, startY + 130)
       .text(`المبلغ: ${payment.amount.toLocaleString()} دج`, 300, startY + 130);

    doc.text(`Payment Method: ${payment.method}`, 50, startY + 160)
       .text(`طريقة الدفع: ${payment.method}`, 300, startY + 160);

    doc.text(`Subscription Type: ${payment.subscriptionType}`, 50, startY + 190)
       .text(`نوع الاشتراك: ${payment.subscriptionType}`, 300, startY + 190);

    doc.text(`Status: ${payment.status}`, 50, startY + 220)
       .text(`الحالة: ${payment.status}`, 300, startY + 220);

    // Notes if any
    if (payment.notes) {
      doc.text(`Notes: ${payment.notes}`, 50, startY + 260)
         .text(`ملاحظات: ${payment.notes}`, 300, startY + 260);
    }

    // Footer
    doc.fontSize(10)
       .text('Thank you for your payment / شكراً لدفعكم', 50, startY + 320, { align: 'center' })
       .text('Generated on: ' + new Date().toLocaleDateString(), 50, startY + 340, { align: 'center' });

    // Signature area
    doc.text('_______________________', 400, startY + 380)
       .text('Authorized Signature', 420, startY + 400)
       .text('التوقيع المعتمد', 430, startY + 420);

    // Finalize the PDF
    doc.end();
  } catch (error) {
    console.error('Error generating PDF receipt:', error);
    res.status(500).json({ message: 'Error generating PDF receipt' });
  }
};

export const generateStudentReport = async (
  student: any,
  progressLogs: any[],
  attendanceRecords: any[],
  res: Response
): Promise<void> => {
  try {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="student-report-${student.studentId}.pdf"`);
    
    doc.pipe(res);

    // Header
    doc.font('Helvetica-Bold')
       .fontSize(20)
       .text('Student Progress Report', 50, 50, { align: 'center' })
       .fontSize(16)
       .text('تقرير تقدم الطالب', 50, 80, { align: 'center' });

    // Student info
    const startY = 130;
    doc.fontSize(12).font('Helvetica');
    
    doc.text(`Student Name: ${student.firstName} ${student.lastName}`, 50, startY)
       .text(`Student ID: ${student.studentId}`, 50, startY + 20)
       .text(`Father Name: ${student.fatherName}`, 50, startY + 40)
       .text(`Grade Level: ${student.gradeLevel}`, 50, startY + 60)
       .text(`Status: ${student.status}`, 50, startY + 80);

    // Progress summary
    doc.fontSize(14).font('Helvetica-Bold')
       .text('Quran Progress Summary', 50, startY + 120);

    doc.fontSize(10).font('Helvetica');
    const memorization = progressLogs.filter(p => p.activityType === 'memorization').length;
    const revision = progressLogs.filter(p => p.activityType === 'revision').length;
    const tajweed = progressLogs.filter(p => p.activityType === 'tajweed').length;

    doc.text(`Total Progress Entries: ${progressLogs.length}`, 50, startY + 150)
       .text(`Memorization Sessions: ${memorization}`, 50, startY + 170)
       .text(`Revision Sessions: ${revision}`, 50, startY + 190)
       .text(`Tajweed Sessions: ${tajweed}`, 50, startY + 210);

    // Attendance summary
    doc.fontSize(14).font('Helvetica-Bold')
       .text('Attendance Summary', 50, startY + 250);

    doc.fontSize(10).font('Helvetica');
    const present = attendanceRecords.filter(a => a.status === 'present').length;
    const absent = attendanceRecords.filter(a => a.status === 'absent').length;
    const attendanceRate = attendanceRecords.length > 0 ? (present / attendanceRecords.length * 100).toFixed(1) : '0';

    doc.text(`Total Days: ${attendanceRecords.length}`, 50, startY + 280)
       .text(`Present: ${present}`, 50, startY + 300)
       .text(`Absent: ${absent}`, 50, startY + 320)
       .text(`Attendance Rate: ${attendanceRate}%`, 50, startY + 340);

    // Recent progress (last 10 entries)
    if (progressLogs.length > 0) {
      doc.fontSize(14).font('Helvetica-Bold')
         .text('Recent Progress (Last 10 Entries)', 50, startY + 380);

      doc.fontSize(8).font('Helvetica');
      let yPos = startY + 410;
      
      progressLogs.slice(0, 10).forEach((log, index) => {
        if (yPos > 700) { // Start new page if needed
          doc.addPage();
          yPos = 50;
        }
        
        doc.text(`${index + 1}. ${log.date} - ${log.surahId.name} (${log.startVerse}-${log.endVerse}) - ${log.activityType}`, 50, yPos);
        yPos += 15;
      });
    }

    // Footer
    doc.fontSize(10)
       .text('Generated on: ' + new Date().toLocaleDateString(), 50, 750, { align: 'center' });

    doc.end();
  } catch (error) {
    console.error('Error generating student report:', error);
    res.status(500).json({ message: 'Error generating student report' });
  }
};
