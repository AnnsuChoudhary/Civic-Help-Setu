import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import StreetTreeHazardReportingWorkspace from './StreetTreeHazardReportingWorkspace';
const renderPage=()=>render(<MemoryRouter><StreetTreeHazardReportingWorkspace/></MemoryRouter>);
describe('Public Street Tree Pruning and Hazard Reporting Guide',()=>{
 it('renders safety guidance and privacy note',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Street Tree Hazard Report Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive location detail',()=>{renderPage();const input=screen.getByLabelText('City or local body');fireEvent.change(input,{target:{value:'Example area'}});expect(input.value).toBe('Example area');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});