import { describe, it, expect } from 'vitest';
import { chartMarkOpacity, chartSelection, chartWindow, chartDomain } from '../../client/src/utils/chartViewport.js';

describe('interactive bar chart presentation', () => {
  it('highlights selected categories and series without filtering the dataset', () => {
    expect(chartMarkOpacity(0,'value',null,null)).toBe(1);
    expect(chartMarkOpacity(1,'value',1,null)).toBe(1);
    expect(chartMarkOpacity(0,'value',1,null)).toBe(.25);
    expect(chartMarkOpacity(1,'collected',1,'value')).toBe(.25);
    expect(chartMarkOpacity(1,'value',1,'value')).toBe(1);
  });
  it('inspects exact values and full labels, including zero and grouped series', () => {
    const rows=Object.freeze([Object.freeze({label:'Long customer label',value:12345.67,collected:0}),Object.freeze({label:'Second',value:89000,collected:100})]);
    const series=[{key:'value',name:'Billed',color:(_r,i)=>i?'green':'purple'},{key:'collected',name:'Collected',fill:'green'}];
    expect(chartSelection(rows,0,series,'label')).toEqual({index:0,label:'Long customer label',values:[{key:'value',name:'Billed',value:12345.67,color:'purple'},{key:'collected',name:'Collected',value:0,color:'green'}]});
    expect(chartSelection(rows,null,series,'label')).toBeNull();
    expect(chartSelection(rows,2,series,'label')).toBeNull();
    expect(chartDomain(rows,series.map(s=>s.key))).toEqual([0,89000]);
    expect(chartWindow(rows,1,1).rows).toEqual([rows[1]]);
    expect(rows[0].value).toBe(12345.67);
  });
});
