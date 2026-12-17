import { describe, it, expect } from 'vitest';
import { statusPieData, ringPath } from '../../client/src/utils/statusPie.js';
import { aggregateDashboard, dashboardBounds } from '../../shared/dashboardReport.js';

describe('invoice status pie presentation', () => {
  it('uses the actual counts without changing values, order or the original object', () => {
    const counts = Object.freeze({upcoming: 24, overdue: 16, paid: 60});
    const {total,slices} = statusPieData(counts);
    expect(total).toBe(100);
    expect(slices.map(x=>[x.key,x.count,x.share])).toEqual([['upcoming',24,.24],['overdue',16,.16],['paid',60,.6]]);
    expect(slices[2].end).toBeCloseTo(1);
  });
  it('shows all three legend categories even when their counts are zero', () => {
    const empty = statusPieData({});
    expect(empty.total).toBe(0);
    expect(empty.slices.map(s=>s.share)).toEqual([0,0,0]);
    expect(ringPath(0,0)).toBe('');
    const single = statusPieData({paid: 5});
    expect(single.slices[2].share).toBe(1);
    expect((ringPath(0,1).match(/ A /g)||[]).length).toBe(4);
    expect(ringPath(.2,.5)).not.toMatch(/NaN|Infinity/);
  });
  it('uses the existing API classification for every reporting period', () => {
    const row = {date_issued:'2026-10-01',delivery_date:'2026-10-01',due_date:'2026-10-31',amount_centavos:10000,amount_paid_centavos:0,payment_status:'Pending',client_name:'A',product_service:'P'};
    const rows=[{...row,id:1},{...row,id:2,amount_paid_centavos:10000,payment_status:'Paid'},{...row,id:3,due_date:'2026-10-10'},{...row,id:4,payment_status:'Cancelled'}];
    for (const range of ['month','quarter','year']) {
      const report=aggregateDashboard(rows,[],dashboardBounds(range,'2026-10-20'));
      const pie=statusPieData(report.month.counts);
      expect(pie.total).toBe(3);
      for(const s of pie.slices) expect(s.count).toBe(report.month.lists[s.key].length);
    }
  });
});
