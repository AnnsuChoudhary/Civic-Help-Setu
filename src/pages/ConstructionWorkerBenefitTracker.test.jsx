import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ConstructionWorkerBenefitTracker from './ConstructionWorkerBenefitTracker';
const renderPage=()=>render(<MemoryRouter><ConstructionWorkerBenefitTracker/></MemoryRouter>);
describe('Construction Worker Welfare Board Benefit Application Tracker Guide',()=>{
 it('renders the workspace and privacy warning',()=>{renderPage();expect(screen.getByRole('heading',{name:'Construction Worker Welfare Board Benefit Tracker'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive detail',()=>{renderPage();const input=screen.getByLabelText('State or UT');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});