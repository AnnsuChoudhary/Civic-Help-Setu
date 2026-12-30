// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import TrafficCalmingEngineeringReviewTracker from './TrafficCalmingEngineeringReviewTracker.jsx';
import guide from '../../data/nsoc26-guides/public-road-traffic-calming-engineering-review.js';
describe('TrafficCalmingEngineeringReviewTracker',()=>{
 it('renders the reporting navigator and safety notice',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Confirm access and public right-of-way safely/)).toBeTruthy();});
 it('displays readiness tasks and jurisdiction guidance',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Readiness checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Routing guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local report draft',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Prepare a report'}));fireEvent.change(screen.getByLabelText('Report title'),{target:{value:'Public asset concern'}});fireEvent.change(screen.getByLabelText('Defect category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Approximate public location'),{target:{value:'Near public crossing'}});fireEvent.click(screen.getByRole('button',{name:'Save local report'}));expect(screen.getByText('Public asset concern')).toBeTruthy();});
});
