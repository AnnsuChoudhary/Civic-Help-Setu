import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import MaternityBenefitReadinessWorkspace from './MaternityBenefitReadinessWorkspace';
const renderPage=()=>render(<MemoryRouter><MaternityBenefitReadinessWorkspace/></MemoryRouter>);
describe('Women Worker Maternity Benefit Application Readiness Guide',()=>{
 it('renders the guide and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Maternity Benefit Application Readiness Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive detail',()=>{renderPage();const input=screen.getByLabelText('Employment category');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});