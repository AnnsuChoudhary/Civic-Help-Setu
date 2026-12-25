import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import SchoolDisabilityAccommodationWorkspace from './SchoolDisabilityAccommodationWorkspace';
const renderPage=()=>render(<MemoryRouter><SchoolDisabilityAccommodationWorkspace/></MemoryRouter>);
describe('School Disability Accommodation Request Preparation Tool',()=>{
 it('renders feature guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'School Disability Accommodation Request Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive detail',()=>{renderPage();const input=screen.getByLabelText('School or examination authority');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('updates checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});