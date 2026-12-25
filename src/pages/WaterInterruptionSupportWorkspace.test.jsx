import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import WaterInterruptionSupportWorkspace from './WaterInterruptionSupportWorkspace';
const renderPage=()=>render(<MemoryRouter><WaterInterruptionSupportWorkspace/></MemoryRouter>);
describe('Water Supply Interruption Notice and Tanker Request Directory',()=>{
 it('renders the guide and privacy note',()=>{renderPage();expect(screen.getByRole('heading',{name:'Water Interruption and Tanker Request Guide'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive location detail',()=>{renderPage();const input=screen.getByLabelText('City or local body');fireEvent.change(input,{target:{value:'Example locality'}});expect(input.value).toBe('Example locality');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});