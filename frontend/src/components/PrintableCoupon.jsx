import { useRef, useEffect } from 'react';

const PrintableCoupon = ({ uid, date, time, onPrintComplete }) => {
  const printRef = useRef(null);

  useEffect(() => {
    // Auto-print when component mounts
    const timer = setTimeout(() => {
      handlePrint();
    }, 500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePrint = () => {
    if (printRef.current) {
      const printContents = printRef.current.innerHTML;
      const printWindow = window.open('', '_blank', 'width=400,height=600');
      
      if (!printWindow) {
        console.error("Could not open print window");
        if (onPrintComplete) {
          onPrintComplete();
        }
        return;
      }
      
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Lunch Coupon - ${uid}</title>
            <style>
              @page {
                size: 80mm auto;
                margin: 0;
              }
              
              @media print {
                body {
                  margin: 0;
                  padding: 0;
                }
                
                .no-print {
                  display: none !important;
                }
              }
              
              body {
                font-family: 'Courier New', monospace;
                width: 80mm;
                margin: 0 auto;
                padding: 10mm;
                background: white;
              }
              
              .coupon {
                border: 2px dashed #333;
                padding: 5mm;
                text-align: center;
              }
              
              .header {
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 5mm;
                text-transform: uppercase;
                border-bottom: 2px solid #333;
                padding-bottom: 3mm;
              }
              
              .uid {
                font-size: 32px;
                font-weight: bold;
                margin: 5mm 0;
                letter-spacing: 2px;
              }
              
              .details {
                margin: 5mm 0;
                font-size: 14px;
              }
              
              .detail-row {
                display: flex;
                justify-content: space-between;
                padding: 2mm 0;
                border-bottom: 1px dotted #999;
              }
              
              .label {
                font-weight: bold;
              }
              
              .footer {
                margin-top: 5mm;
                padding-top: 3mm;
                border-top: 2px solid #333;
                font-size: 10px;
                color: #666;
              }
              
              .barcode {
                margin: 5mm 0;
                font-size: 24px;
                letter-spacing: 1px;
                font-family: 'Libre Barcode 39', monospace;
              }
            </style>
          </head>
          <body>
            ${printContents}
          </body>
        </html>
      `);
      
      printWindow.document.close();
      
      // Wait for content to load, then print
      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
        
        if (onPrintComplete) {
          onPrintComplete();
        }
      };
    }
  };

  return (
    <div style={{ display: 'none' }}>
      <div ref={printRef}>
        <div className="coupon">
          <div className="header">
            CANTEEN LUNCH PASS
          </div>
          
          <div className="uid">
            {uid}
          </div>
          
          <div className="barcode">
            *{uid}*
          </div>
          
          <div className="details">
            <div className="detail-row">
              <span className="label">DATE:</span>
              <span>{new Date(date + 'T00:00:00').toLocaleDateString('en-US', { 
                day: '2-digit', 
                month: 'short', 
                year: 'numeric' 
              })}</span>
            </div>
            
            <div className="detail-row">
              <span className="label">TIME:</span>
              <span>{time}</span>
            </div>
            
            <div className="detail-row">
              <span className="label">ENTRY ID:</span>
              <span>{uid}</span>
            </div>
          </div>
          
          <div className="footer">
            Valid for: {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { 
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
            <br/>
            <small>Canteen Registry System</small>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintableCoupon;