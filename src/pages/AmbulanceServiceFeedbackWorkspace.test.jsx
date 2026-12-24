import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import AmbulanceServiceFeedbackWorkspace from './AmbulanceServiceFeedbackWorkspace';
const renderPage=()=>render(<MemoryRouter><AmbulanceServiceFeedbackWorkspace/></MemoryRouter>);
describe('Public Ambulance Service Complaint and Feedback Guide',()=>{
 it('renders guidance and privacy warning',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Ambulance Service Feedback Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive service detail',()=>{renderPage();const input=screen.getByLabelText('State or UT');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});