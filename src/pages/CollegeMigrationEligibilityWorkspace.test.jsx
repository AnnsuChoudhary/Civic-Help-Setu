import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import CollegeMigrationEligibilityWorkspace from './CollegeMigrationEligibilityWorkspace';
const renderPage=()=>render(<MemoryRouter><CollegeMigrationEligibilityWorkspace/></MemoryRouter>);
describe('College Migration Certificate and University Eligibility Guide',()=>{
 it('renders feature guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'College Migration and Eligibility Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive detail',()=>{renderPage();const input=screen.getByLabelText('Previous institution');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('updates checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});