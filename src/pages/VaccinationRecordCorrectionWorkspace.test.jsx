import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import VaccinationRecordCorrectionWorkspace from './VaccinationRecordCorrectionWorkspace';
const renderPage=()=>render(<MemoryRouter><VaccinationRecordCorrectionWorkspace/></MemoryRouter>);
describe('Vaccination Record Name or Date Correction Guide',()=>{
 it('renders guidance and privacy warning',()=>{renderPage();expect(screen.getByRole('heading',{name:'Vaccination Record Correction Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive service detail',()=>{renderPage();const input=screen.getByLabelText('Record portal or facility');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});