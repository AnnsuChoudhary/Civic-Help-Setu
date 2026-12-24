import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import HospitalMedicalRecordRequestWorkspace from './HospitalMedicalRecordRequestWorkspace';
const renderPage=()=>render(<MemoryRouter><HospitalMedicalRecordRequestWorkspace/></MemoryRouter>);
describe('Public Hospital Medical Record Copy Request Guide',()=>{
 it('renders the guide and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Hospital Medical Record Request Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive facility name',()=>{renderPage();const input=screen.getByLabelText('Hospital or public health facility');fireEvent.change(input,{target:{value:'Example public facility'}});expect(input.value).toBe('Example public facility');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});