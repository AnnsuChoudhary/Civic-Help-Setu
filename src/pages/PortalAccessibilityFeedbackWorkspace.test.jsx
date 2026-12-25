import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import PortalAccessibilityFeedbackWorkspace from './PortalAccessibilityFeedbackWorkspace';
const renderPage=()=>render(<MemoryRouter><PortalAccessibilityFeedbackWorkspace/></MemoryRouter>);
describe('Public Service Portal Accessibility Feedback Directory',()=>{
 it('renders accessibility guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public Service Portal Accessibility Feedback Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive portal name',()=>{renderPage();const input=screen.getByLabelText('Government portal or mobile service');fireEvent.change(input,{target:{value:'Example portal'}});expect(input.value).toBe('Example portal');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});