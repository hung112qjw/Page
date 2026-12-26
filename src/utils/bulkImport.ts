import type { ContentType, PostInsert, PostSection } from '../types/database';
import { getSectionByKey } from './constants';
import { parseEmbedUrl, parseSafeHttpsUrl } from './embed';

export interface BulkRowResult {
  rowNumber: number;
  rawTitle: string;
  valid: boolean;
  errors: string[];
  hasDriveLink: boolean;
  payload?: PostInsert;
}

export interface BulkParseSummary {
  format: 'json' | 'delimited';
  rows: BulkRowResult[];
  validPayloads: PostInsert[];
  invalidCount: number;
  driveWarningCount: number;
}

const VALID_SECTIONS = new Set<PostSection>([
  'video_cam_hung',
  'san_pham',
  'tuyen_sinh',
  'video_tu_hoc',
  'sach',
  'hoat_dong',
]);

const SECTION_ALIASES: Record<string, PostSection> = {
  video_cam_hung: 'video_cam_hung',
  'video truyền cảm hứng': 'video_cam_hung',
  'video cam hung': 'video_cam_hung',
  san_pham: 'san_pham',
  'sản phẩm hs': 'san_pham',
  'sản phẩm': 'san_pham',
  'san pham': 'san_pham',
  tuyen_sinh: 'tuyen_sinh',
  'tuyển sinh': 'tuyen_sinh',
  'đại học': 'tuyen_sinh',
  'tuyen sinh': 'tuyen_sinh',
  video_tu_hoc: 'video_tu_hoc',
  'video tự học': 'video_tu_hoc',
  'video tu hoc': 'video_tu_hoc',
  sach: 'sach',
  'sách': 'sach',
  'sách hay': 'sach',
  hoat_dong: 'hoat_dong',
  'hoạt động': 'hoat_dong',
  'hoạt động lớp': 'hoat_dong',
  'hoat dong': 'hoat_dong',
};

const VALID_CONTENT_TYPES = new Set<ContentType>([
  'youtube',
  'drive_doc',
  'canva',
  'image',
  'article',
  'book',
  'activity',
]);

function normalizeSection(raw: string | undefined, fallback: PostSection): PostSection | null {
  if (!raw || !raw.trim()) return fallback;
  const key = raw.trim().toLowerCase();
  if (SECTION_ALIASES[key]) return SECTION_ALIASES[key];
  if (VALID_SECTIONS.has(key as PostSection)) return key as PostSection;
  return null;
}

function inferContentType(
  section: PostSection,
  sourceUrl: string | null,
  explicitType?: string
): ContentType | null {
  if (explicitType && explicitType.trim()) {
    const clean = explicitType.trim().toLowerCase() as ContentType;
    return VALID_CONTENT_TYPES.has(clean) ? clean : null;
  }

  if (sourceUrl) {
    const embed = parseEmbedUrl(sourceUrl);
    if (embed.kind === 'youtube') return 'youtube';
    if (embed.kind === 'canva') return 'canva';
    if (embed.kind === 'drive') {
      return section === 'sach' ? 'book' : 'drive_doc';
    }
  }

  return getSectionByKey(section).defaultContentType;
}

function isSafeThumbnail(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  return parseSafeHttpsUrl(url) !== null;
}

function validateAndBuildRow(
  rowNumber: number,
  fields: {
    section?: string;
    sub_category?: string;
    title?: string;
    source_url?: string;
    description?: string;
    content_type?: string;
    author_name?: string;
    thumbnail_url?: string;
    body_content?: string;
  },
  defaultSection: PostSection,
  defaultPublished: boolean
): BulkRowResult {
  const errors: string[] = [];
  const rawTitle = (fields.title ?? '').trim();

  const section = normalizeSection(fields.section, defaultSection);
  if (!section) {
    errors.push(`Chuyên mục "${fields.section ?? ''}" không hợp lệ.`);
  }

  if (!rawTitle) {
    errors.push('Thiếu tiêu đề bài.');
  } else if (rawTitle.length > 300) {
    errors.push('Tiêu đề vượt quá 300 ký tự.');
  }

  const description = (fields.description ?? '').trim();
  if (description.length > 1000) {
    errors.push('Mô tả ngắn vượt quá 1.000 ký tự.');
  }

  const sourceUrl = (fields.source_url ?? '').trim() || null;
  let hasDriveLink = false;
  if (sourceUrl) {
    if (!parseSafeHttpsUrl(sourceUrl)) {
      errors.push('Link nguồn phải bắt đầu bằng https://');
    } else if (parseEmbedUrl(sourceUrl).kind === 'drive') {
      hasDriveLink = true;
    }
  }

  const thumbnailUrl = (fields.thumbnail_url ?? '').trim() || null;
  if (thumbnailUrl && !isSafeThumbnail(thumbnailUrl)) {
    errors.push('Link ảnh bìa phải là https:// hoặc đường dẫn /...');
  }

  const bodyContent = (fields.body_content ?? '').trim() || null;
  if (bodyContent && bodyContent.length > 20000) {
    errors.push('Nội dung chi tiết vượt quá 20.000 ký tự.');
  }

  const resolvedSection = section ?? defaultSection;
  const contentType = inferContentType(resolvedSection, sourceUrl, fields.content_type);
  if (!contentType) {
    errors.push(`Loại nội dung "${fields.content_type ?? ''}" không hợp lệ.`);
  }

  const subCategory =
    (fields.sub_category ?? '').trim() ||
    getSectionByKey(resolvedSection).subCategories[0] ||
    'Chung';

  const authorName = (fields.author_name ?? '').trim().slice(0, 100) || 'Quản trị viên';

  if (errors.length > 0 || !section || !contentType) {
    return { rowNumber, rawTitle: rawTitle || '(Trống)', valid: false, errors, hasDriveLink };
  }

  return {
    rowNumber,
    rawTitle,
    valid: true,
    errors: [],
    hasDriveLink,
    payload: {
      section,
      sub_category: subCategory.slice(0, 120),
      content_type: contentType,
      title: rawTitle,
      description,
      body_content: bodyContent,
      source_url: sourceUrl,
      thumbnail_url: thumbnailUrl,
      author_name: authorName,
      is_published: defaultPublished,
    },
  };
}

export function parseBulkInput(
  rawText: string,
  defaultSection: PostSection,
  defaultPublished: boolean
): BulkParseSummary {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      format: 'delimited',
      rows: [],
      validPayloads: [],
      invalidCount: 0,
      driveWarningCount: 0,
    };
  }

  // Tự động nhận diện JSON array
  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON phải là một mảng [...]');
      }
      const rows: BulkRowResult[] = parsed.map((item, idx) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          return {
            rowNumber: idx + 1,
            rawTitle: '(Không hợp lệ)',
            valid: false,
            errors: ['Mỗi phần tử JSON phải là một object { ... }.'],
            hasDriveLink: false,
          };
        }
        const rec = item as Record<string, unknown>;
        return validateAndBuildRow(
          idx + 1,
          {
            section: typeof rec.section === 'string' ? rec.section : undefined,
            sub_category: typeof rec.sub_category === 'string' ? rec.sub_category : undefined,
            title: typeof rec.title === 'string' ? rec.title : undefined,
            source_url: typeof rec.source_url === 'string' ? rec.source_url : undefined,
            description: typeof rec.description === 'string' ? rec.description : undefined,
            content_type: typeof rec.content_type === 'string' ? rec.content_type : undefined,
            author_name: typeof rec.author_name === 'string' ? rec.author_name : undefined,
            thumbnail_url: typeof rec.thumbnail_url === 'string' ? rec.thumbnail_url : undefined,
            body_content: typeof rec.body_content === 'string' ? rec.body_content : undefined,
          },
          defaultSection,
          defaultPublished
        );
      });

      const validPayloads = rows.flatMap((r) => (r.valid && r.payload ? [r.payload] : []));
      return {
        format: 'json',
        rows,
        validPayloads,
        invalidCount: rows.filter((r) => !r.valid).length,
        driveWarningCount: rows.filter((r) => r.valid && r.hasDriveLink).length,
      };
    } catch (err) {
      return {
        format: 'json',
        rows: [
          {
            rowNumber: 1,
            rawTitle: 'Lỗi cú pháp JSON',
            valid: false,
            errors: [err instanceof Error ? err.message : 'JSON không hợp lệ.'],
            hasDriveLink: false,
          },
        ],
        validPayloads: [],
        invalidCount: 1,
        driveWarningCount: 0,
      };
    }
  }

  // Dạng dán từng dòng: phân cách bằng Tab (Excel/Sheets) hoặc dấu '|'
  const lines = rawText.split(/\r?\n/);
  const rows: BulkRowResult[] = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) return;

    const delimiter = line.includes('\t') ? '\t' : '|';
    const parts = line.split(delimiter).map((part) => part.trim());

    // Bỏ qua dòng tiêu đề nếu có
    const firstLower = (parts[0] ?? '').toLowerCase();
    const secondLower = (parts[1] ?? '').toLowerCase();
    if (
      (firstLower === 'section' || firstLower === 'chuyen muc' || firstLower === 'chuyên mục') &&
      (secondLower.includes('sub') || secondLower.includes('nhánh') || secondLower.includes('title'))
    ) {
      return;
    }

    // Chế độ siêu nhanh 2 cột: "Tiêu đề | Link" (dùng defaultSection)
    if (parts.length === 2 && !normalizeSection(parts[0], 'video_tu_hoc' as PostSection)) {
      rows.push(
        validateAndBuildRow(
          idx + 1,
          { title: parts[0], source_url: parts[1] },
          defaultSection,
          defaultPublished
        )
      );
      return;
    }

    // Chế độ chuẩn: section | sub_category | title | source_url | description | content_type | author_name | thumbnail_url
    rows.push(
      validateAndBuildRow(
        idx + 1,
        {
          section: parts[0],
          sub_category: parts[1],
          title: parts[2],
          source_url: parts[3],
          description: parts[4],
          content_type: parts[5],
          author_name: parts[6],
          thumbnail_url: parts[7],
        },
        defaultSection,
        defaultPublished
      )
    );
  });

  const validPayloads = rows.flatMap((r) => (r.valid && r.payload ? [r.payload] : []));
  return {
    format: 'delimited',
    rows,
    validPayloads,
    invalidCount: rows.filter((r) => !r.valid).length,
    driveWarningCount: rows.filter((r) => r.valid && r.hasDriveLink).length,
  };
}

export const BULK_SAMPLE_PIPE = `# Format: section | sub_category | title | source_url | description | content_type | author_name | thumbnail_url
# (Chỉ bắt buộc 3 cột đầu; content_type tự đoán từ link YouTube/Drive/Canva)
video_tu_hoc | Toán học | Chuyên đề Số phức & Ứng dụng | https://www.youtube.com/watch?v=aqz-KE-bpKQ | Video ôn tập trọng tâm HK2 | | Thầy Toán 12A8
sach | Sách kỹ năng | 7 thói quen hiệu quả cho tuổi teen | https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQr/view | Bản PDF đọc trực tiếp | book | Thư viện 12A8
san_pham | PowerPoint / Canva | Slide hướng nghiệp nhóm 3 | https://www.canva.com/design/DAFsample123/view | Thuyết trình tiết HĐTN`;

export const BULK_SAMPLE_JSON = `[
  {
    "section": "tuyen_sinh",
    "sub_category": "Bài viết về tuyển sinh",
    "content_type": "article",
    "title": "Lịch đăng ký xét tuyển sớm các trường top đầu",
    "description": "Tổng hợp mốc thời gian để cả lớp theo dõi kịp thời.",
    "body_content": "Đoạn 1: Các mốc cần lưu ý.\\n\\nĐoạn 2: Chuẩn bị bản scan học bạ và CCCD.",
    "author_name": "Ban hướng nghiệp 12A8"
  },
  {
    "section": "video_cam_hung",
    "sub_category": "Câu chuyện truyền cảm hứng",
    "title": "Hành trình vượt áp lực năm cuối cấp",
    "source_url": "https://youtu.be/YE7VzlLtp-4",
    "description": "Chia sẻ ngắn giúp lấy lại tinh thần trước kỳ thi.",
    "author_name": "GVCN 12A8"
  }
]`;
