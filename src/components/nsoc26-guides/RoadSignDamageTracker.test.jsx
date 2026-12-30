// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import RoadSignDamageTracker from './RoadSignDamageTracker.jsx';
import guide from '../../data/nsoc26-guides/road-sign-damage-accountability-tracker.js';
describe('RoadSignDamageTracker',()=>{
 it('renders the reporting navigator and safety notice',()=>{render(<RoadSignDamageTracker guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Do not enter traffic lanes/)).toBeTruthy();});
 it('displays readiness tasks and jurisdiction guidance',()=>{render(<RoadSignDamageTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Readiness checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Routing guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local report draft',()=>{render(<RoadSignDamageTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Prepare a report'}));fireEvent.change(screen.getByLabelText('Report title'),{target:{value:'Public asset concern'}});fireEvent.change(screen.getByLabelText('Defect category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Approximate public location'),{target:{value:'Near public crossing'}});fireEvent.click(screen.getByRole('button',{name:'Save local report'}));expect(screen.getByText('Public asset concern')).toBeTruthy();});

  it('searches road sign defects and opens safety guidance',()=>{
    render(<RoadSignDamageTracker guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Defect scenarios'}));
    expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search sign defects'),{target:{value:'unreadable'}});
    expect(screen.getByText(/Showing 8 of 96 scenarios/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Sign face unreadable/})[0]);
    expect(screen.getByText(/Safety precautions/)).toBeTruthy();
  });
  it('classifies a defect and lists report readiness gaps',()=>{
    render(<RoadSignDamageTracker guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Defect scenarios'}));
    fireEvent.change(screen.getByLabelText('Observed defect'),{target:{value:'The sign face is unreadable and faded'}});
    expect(screen.getByText('Sign face unreadable')).toBeTruthy();
    expect(screen.getByText(/Report preparation incomplete/)).toBeTruthy();
  });
});
