import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import HospitalReferralFollowupWorkspace from './HospitalReferralFollowupWorkspace';
const renderPage=()=>render(<MemoryRouter><HospitalReferralFollowupWorkspace/></MemoryRouter>);
describe('Government Hospital Referral Letter and Follow-Up Checklist',()=>{
 it('renders the guide and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Hospital Referral Follow-up Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive facility name',()=>{renderPage();const input=screen.getByLabelText('Referring facility');fireEvent.change(input,{target:{value:'Example public facility'}});expect(input.value).toBe('Example public facility');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});