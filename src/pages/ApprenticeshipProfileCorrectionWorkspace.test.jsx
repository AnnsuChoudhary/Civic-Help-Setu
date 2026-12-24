import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ApprenticeshipProfileCorrectionWorkspace from './ApprenticeshipProfileCorrectionWorkspace';
const renderPage=()=>render(<MemoryRouter><ApprenticeshipProfileCorrectionWorkspace/></MemoryRouter>);
describe('Apprenticeship Candidate Profile Correction and Duplicate Registration Guide',()=>{
 it('renders safe profile guidance',()=>{renderPage();expect(screen.getByRole('heading',{name:'Apprenticeship Profile Correction Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive portal name',()=>{renderPage();const input=screen.getByLabelText('Apprenticeship portal');fireEvent.change(input,{target:{value:'Official apprenticeship portal'}});expect(input.value).toBe('Official apprenticeship portal');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});