// @vitest-environment jsdom
import {afterEach,describe,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import Workspace from './Workspace.jsx';
import {config} from './config.js';
afterEach(()=>{cleanup();window.localStorage.clear();});
describe('issue #8140 directory audit workspace',()=>{
 it('renders the issue-specific title, caution and checklist',()=>{render(<Workspace/>);expect(screen.getByRole('heading',{name:config.title})).toBeTruthy();expect(screen.getByText(config.caution)).toBeTruthy();expect(screen.getByRole('progressbar',{name:/readiness checklist/i})).toBeTruthy();});
 it('requires the fields before creating a browser-local draft',()=>{render(<Workspace/>);fireEvent.click(screen.getByRole('button',{name:/save local draft/i}));expect(screen.getByText(/complete the highlighted fields/i)).toBeTruthy();for(const field of config.fields){if(!field.required)continue;const control=document.getElementById(field.name);const value=field.type==='url'?'https://example.gov.in/notice':field.type==='date'?'2026-12-01':field.type==='select'?field.options[0]:'Example value';fireEvent.change(control,{target:{value}});}fireEvent.click(screen.getByRole('button',{name:/save local draft/i}));expect(screen.getByText(/saved in this browser only/i)).toBeTruthy();});
 it('tracks checklist progress and prepares a local note',()=>{render(<Workspace/>);fireEvent.click(screen.getAllByRole('checkbox')[0]);expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(String(Math.round(100/config.checklist.length)));fireEvent.click(screen.getByRole('button',{name:/prepare note/i}));expect(screen.getByText(/Review before using/i)).toBeTruthy();});
 it('keeps CSV export disabled when the local queue is empty',()=>{render(<Workspace/>);expect(screen.getByRole('button',{name:/export csv/i}).disabled).toBe(true);});
});
