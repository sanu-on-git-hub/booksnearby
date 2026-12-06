-- Seed broad book categories for all readers + academic levels
INSERT INTO public.categories (kind, name, slug, sort_order) VALUES
  -- Broad reader categories (stored as subjects/categories)
  ('subject', 'Fiction & Novels', 'cat-fiction', 1),
  ('subject', 'Non-Fiction & Self-Help', 'cat-nonfiction', 2),
  ('subject', 'Science & Technology', 'cat-scitech', 3),
  ('subject', 'Business, Finance & Startups', 'cat-business', 4),
  ('subject', 'Biography & History', 'cat-biography', 5),
  ('subject', 'Children & Young Adult', 'cat-children', 6),
  ('subject', 'Poetry & Classic Literature', 'cat-poetry', 7),
  ('subject', 'Comics, Manga & Graphic Novels', 'cat-comics', 8),
  ('subject', 'Academic & Exam Prep', 'cat-academic', 9),
  ('subject', 'Mathematics', 'sub-mathematics', 10),
  ('subject', 'Physics', 'sub-physics', 20),
  ('subject', 'Chemistry & Biology', 'sub-science', 30),
  ('subject', 'Computer Science & Programming', 'sub-cs', 40),

  -- Reader levels / audiences
  ('education_level', 'General Reader', 'level-general', 1),
  ('education_level', 'Children / Young Adult', 'level-kids', 5),
  ('education_level', 'Class 6-10 (School)', 'level-school', 10),
  ('education_level', 'Class 11-12 / Junior College', 'level-senior-school', 20),
  ('education_level', 'College / University', 'level-university', 30),
  ('education_level', 'Competitive Exams (JEE/NEET/UPSC/CAT)', 'level-competitive', 40),
  ('education_level', 'Professional / Reference', 'level-professional', 50),

  -- Editions / Curricula
  ('board', 'General / Trade Paperback', 'board-trade', 1),
  ('board', 'Hardcover / Collector Edition', 'board-hardcover', 5),
  ('board', 'CBSE / NCERT', 'board-cbse', 10),
  ('board', 'ICSE / ISC', 'board-icse', 20),
  ('board', 'State Board', 'board-state', 30),
  ('board', 'University / Technical', 'board-university', 50)
ON CONFLICT (slug) DO NOTHING;
