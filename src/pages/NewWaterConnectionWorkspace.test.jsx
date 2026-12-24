import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import NewWaterConnectionWorkspace from './NewWaterConnectionWorkspace';
const renderPage=()=>render(<MemoryRouter><NewWaterConnectionWorkspace/></MemoryRouter>);
describe('Public Water Connection New Application Preparation Guide',()=>{
 it('renders the guide and privacy note',()=>{renderPage();expect(screen.getByRole('heading',{name:'New Public Water Connection Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive location detail',()=>{renderPage();const input=screen.getByLabelText('State or UT');fireEvent.change(input,{target:{value:'Example locality'}});expect(input.value).toBe('Example locality');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});