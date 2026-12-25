import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import PublicExamAccessSupportWorkspace from './PublicExamAccessSupportWorkspace';
const renderPage=()=>render(<MemoryRouter><PublicExamAccessSupportWorkspace/></MemoryRouter>);
describe('Public Examination Scribe and Assistive Technology Request Guide',()=>{
 it('renders current-notice guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Examination Access Support Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts an exam authority',()=>{renderPage();const input=screen.getByLabelText('Examination authority or board');fireEvent.change(input,{target:{value:'Example Board'}});expect(input.value).toBe('Example Board');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});