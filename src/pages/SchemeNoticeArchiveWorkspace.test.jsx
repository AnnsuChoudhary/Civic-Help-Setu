import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import SchemeNoticeArchiveWorkspace from './SchemeNoticeArchiveWorkspace';
const renderPage=()=>render(<MemoryRouter><SchemeNoticeArchiveWorkspace/></MemoryRouter>);
describe('Official Scheme Application Window and Notice Archive',()=>{
 it('renders archive guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Official Scheme Application Window and Notice Archive'})).toBeTruthy();expect(screen.getByText(/No application window is assumed to be open/i)).toBeTruthy();});
 it('requires an official source before adding a notice',()=>{renderPage();fireEvent.change(screen.getByLabelText('Scheme or notice title'),{target:{value:'Example scheme notice'}});fireEvent.click(screen.getByRole('button',{name:'Add notice to this session'}));expect(screen.getByRole('status').textContent).toMatch(/official HTTPS source URL/i);});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});