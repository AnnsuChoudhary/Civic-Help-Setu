import './ServiceDescription.css';

const HEADING_LABELS = new Map([
  ['overview', 'Overview'],
  ['about', 'About this service'],
  ['eligibility', 'Eligibility'],
  ['who can apply', 'Who can apply'],
  ['documents', 'Documents you may need'],
  ['required documents', 'Required documents'],
  ['steps', 'Application steps'],
  ['how to apply', 'How to apply'],
  ['application process', 'Application process'],
  ['benefits', 'Benefits'],
  ['fees', 'Fees'],
  ['processing time', 'Processing time'],
  ['important dates', 'Important dates'],
  ['validity', 'Validity and use'],
]);

const cleanLine = (line) => line.replace(/\s+$/u, '').trim();

const getHeading = (line) => {
  const match = cleanLine(line).match(/^([\p{L}][\p{L}\s&/-]{1,48}):?$/u);
  if (!match) return null;
  return HEADING_LABELS.get(match[1].trim().toLowerCase()) || null;
};

const getListKind = (line) => {
  if (/^\s*(?:[-*•▪])\s+/u.test(line)) return 'unordered';
  if (/^\s*\d+[.)]\s+/u.test(line)) return 'ordered';
  return null;
};

const getListText = (line, kind) => kind === 'ordered'
  ? line.replace(/^\s*\d+[.)]\s+/u, '').trim()
  : line.replace(/^\s*(?:[-*•▪])\s+/u, '').trim();

/**
 * Convert only explicit structure in the supplied description into semantic
 * blocks. No eligibility, document, fee, or process facts are inferred.
 */
export const parseServiceDescription = (value) => {
  const lines = String(value || '').replace(/\r\n?/gu, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = [];
  let listKind = null;

  const flushParagraph = () => {
    const text = paragraph.map(cleanLine).filter(Boolean).join(' ');
    if (text) blocks.push({ type: 'paragraph', text });
    paragraph = [];
  };

  const flushList = () => {
    if (list.length) blocks.push({ type: listKind, items: list });
    list = [];
    listKind = null;
  };

  lines.forEach((rawLine) => {
    const line = cleanLine(rawLine);
    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    const heading = getHeading(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', text: heading });
      return;
    }

    const nextListKind = getListKind(rawLine);
    if (nextListKind) {
      flushParagraph();
      if (listKind && listKind !== nextListKind) flushList();
      listKind = nextListKind;
      list.push(getListText(rawLine, nextListKind));
      return;
    }

    flushList();
    paragraph.push(line);
  });

  flushParagraph();
  flushList();
  return blocks;
};

const ServiceDescription = ({ description, fallback = 'Details for this service are available in the programme information.' }) => {
  const source = typeof description === 'string' && description.trim()
    ? description
    : fallback;
  const blocks = parseServiceDescription(source);

  return (
    <div className="service-description" aria-label="Service description">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return <h3 className="service-description__heading" key={`heading-${index}`}>{block.text}</h3>;
        }
        if (block.type === 'unordered' || block.type === 'ordered') {
          const List = block.type === 'ordered' ? 'ol' : 'ul';
          return (
            <List className="service-description__list" key={`list-${index}`}>
              {block.items.map((item, itemIndex) => <li key={`item-${itemIndex}`}>{item}</li>)}
            </List>
          );
        }
        return <p className="service-description__paragraph" key={`paragraph-${index}`}>{block.text}</p>;
      })}
    </div>
  );
};

export default ServiceDescription;
