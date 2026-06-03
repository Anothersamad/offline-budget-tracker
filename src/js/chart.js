/**
 * Simple canvas-based pie chart renderer.
 * No external dependencies — works fully offline.
 */
const ChartRenderer = {
  colors: [
    '#ea4335', '#4285f4', '#fbbc04', '#34a853', '#a142f4',
    '#ff6d01', '#e91e63', '#00bcd4', '#4caf50', '#607d8b', '#9e9e9e'
  ],

  drawPieChart(data, total) {
    const canvas = document.getElementById('chartCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    // Set canvas size for high DPI
    const displayWidth = canvas.clientWidth || 350;
    const displayHeight = canvas.clientHeight || 250;
    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
    ctx.scale(dpr, dpr);

    // Clear canvas
    ctx.clearRect(0, 0, displayWidth, displayHeight);

    if (!data || data.length === 0 || total === 0) {
      ctx.fillStyle = '#5f6368';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data to display', displayWidth / 2, displayHeight / 2);
      return;
    }

    const centerX = displayWidth / 2;
    const centerY = displayHeight / 2;
    const radius = Math.min(centerX, centerY) - 40;

    let startAngle = -Math.PI / 2;

    data.forEach(([category, amount], index) => {
      const sliceAngle = (amount / total) * 2 * Math.PI;
      const color = this.colors[index % this.colors.length];

      // Draw slice
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Draw label if slice is big enough
      if (sliceAngle > 0.3) {
        const midAngle = startAngle + sliceAngle / 2;
        const labelX = centerX + Math.cos(midAngle) * (radius * 0.65);
        const labelY = centerY + Math.sin(midAngle) * (radius * 0.65);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const percent = ((amount / total) * 100).toFixed(0);
        ctx.fillText(`${percent}%`, labelX, labelY);
      }

      startAngle += sliceAngle;
    });

    // Draw center circle (donut effect)
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Center text
    ctx.fillStyle = '#202124';
    ctx.font = 'bold 16px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`₦${this._shortNumber(total)}`, centerX, centerY - 8);

    ctx.fillStyle = '#5f6368';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.fillText('Total Expenses', centerX, centerY + 12);
  },

  _shortNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  }
};
