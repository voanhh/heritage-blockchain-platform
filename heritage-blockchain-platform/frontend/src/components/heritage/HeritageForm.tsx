import { Edit3, Plus, MapPin, FileText, X, UploadCloud } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { heritagePayloadSchema } from '../../types/heritage';
import type { HeritagePayload, LocationItem } from '../../types/heritage';
import { MediaUploader } from './MediaUploader';
import toast from 'react-hot-toast';
import { mediaApi } from '../../api/media.api';
import { VIETNAM_LOCATIONS } from '../../constants/location'; // Đổi thành '../../constants/locations' nếu tên file của bạn có chữ 's'
interface OptionItem {
  id: string;
  name: string;
}

interface HeritageFormProps {
  initialData?: HeritagePayload | null;
  categories?: OptionItem[];
  organizations?: OptionItem[];
  onSubmit: (data: HeritagePayload) => Promise<void>;
  onCancel?: () => void;
}

const emptyForm: HeritagePayload = {
  heritageCode: '',
  name: '',
  description: '',
  category: '',
  location: [],
  source: '',
  sourceOrganization: '',
  recognizedAt: '',
  sourceDocumentNumber: '',
  sourceUrl: '',
  sourceDocumentCid: '',
  media: [],
};

const SOURCE_SUGGESTIONS = [
  'Cổng thông tin điện tử Cục Di sản văn hóa',
  'Danh mục Di sản văn hóa phi vật thể quốc gia',
  'Danh mục Di tích quốc gia đặc biệt',
  'Hồ sơ kiểm kê di sản văn hóa cấp tỉnh',
  'Khảo sát điền dã thực địa',
  'Công báo / Văn bản quy phạm pháp luật',
];

export function HeritageForm({
  initialData,
  categories = [],
  organizations = [],
  onSubmit,
  onCancel,
}: HeritageFormProps) {
  const [form, setForm] = useState<HeritagePayload>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const isEditing = Boolean(initialData);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [tempLoc, setTempLoc] = useState<LocationItem>({ province: '', district: '', ward: '' });

  useEffect(() => {
    if (initialData) {
      setForm({
        ...initialData,
        location: initialData.location || [],
        media: initialData.media || [],
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
  }, [initialData]);

  const provinceList = Object.keys(VIETNAM_LOCATIONS);
  const districtList = tempLoc.province ? VIETNAM_LOCATIONS[tempLoc.province] || [] : [];

  const handleAddLocation = () => {
    if (!tempLoc.province.trim()) return;

    const newItem: LocationItem = {
      province: tempLoc.province.trim(),
      ...(tempLoc.district?.trim() && { district: tempLoc.district.trim() }),
      ...(tempLoc.ward?.trim() && { ward: tempLoc.ward.trim() }),
    };

    setForm((prev) => ({ ...prev, location: [...(prev.location || []), newItem] }));
    setTempLoc({ province: '', district: '', ward: '' });
    if (errors.location) setErrors((prev) => ({ ...prev, location: undefined }));
  };

  const handleRemoveLocation = (index: number) => {
    setForm((prev) => ({
      ...prev,
      location: (prev.location || []).filter((_, i) => i !== index),
    }));
  };

  const handleUploadLegalDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDoc(true);
    try {
      const res = await mediaApi.uploadLegalDocument(file);
      const { url, cid } = res.data;

      setForm((prev) => ({
        ...prev,
        sourceUrl: url,
        sourceDocumentCid: cid,
      }));
      toast.success('Đã tải lên văn bản pháp lý & khởi tạo CID IPFS thành công!');
    } catch {
      toast.error('Lỗi khi tải văn bản pháp lý');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const validationResult = heritagePayloadSchema.safeParse(form);
    const fieldErrors: Record<string, string[] | undefined> = validationResult.success
      ? {}
      : { ...validationResult.error.flatten().fieldErrors };

    if (!form.media || form.media.length === 0) {
      fieldErrors.media = ['Vui lòng tải lên ít nhất 1 hình ảnh hoặc tư liệu di sản.'];
    }

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      toast.error('Vui lòng kiểm tra lại các trường bắt buộc.');
      return;
    }

    setErrors({});
    await onSubmit(validationResult.data!);

    if (!isEditing) {
      setForm(emptyForm);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full bg-white text-stone-900">
      {/* ================= TIÊU ĐỀ FORM ================= */}
      <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
          {isEditing ? (
            <Edit3 size={18} className="text-[#A50C1E]" />
          ) : (
            <Plus size={18} className="text-[#A50C1E]" />
          )}
        </div>
        <h2
          className="text-base sm:text-lg font-bold text-stone-900 tracking-wide"
          style={{ fontFamily: "'Merriweather', Georgia, serif" }}
        >
          {isEditing ? 'Cập Nhật Hồ Sơ Di Sản' : 'Khai Báo Hồ Sơ Di Sản Mới'}
        </h2>
      </div>

      {/* ================= GRID 3 CỘT THẲNG HÀNG ================= */}
      <div className="mt-5 grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Hàng 1 */}
        <Field
          label="Mã hồ sơ *"
          placeholder="VD: DSVHPVT-038"
          value={form.heritageCode}
          error={errors.heritageCode?.[0]}
          onChange={(val) => setForm({ ...form, heritageCode: val })}
        />

        <Field
          label="Tên di sản *"
          placeholder="Nhập tên chính thức..."
          value={form.name}
          error={errors.name?.[0]}
          onChange={(val) => setForm({ ...form, name: val })}
        />

        <div>
          <label className="block">
            <span className="block text-xs leading-5 font-semibold text-stone-800">
              Loại hình di sản *
            </span>
            <select
              className={`mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-xs text-stone-900 outline-none transition-all cursor-pointer ${errors.category
                ? 'border-red-500'
                : 'border-stone-300 focus:border-[#A50C1E] focus:ring-1 focus:ring-[#A50C1E]/20'
                }`}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="" className="text-stone-400">
                -- Chọn loại hình --
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="text-stone-900">
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-[11px] text-red-600">{errors.category[0]}</p>}
          </label>
        </div>

        {/* Hàng 2 */}
        <Field
          label="Thời điểm ghi danh"
          type="date"
          value={form.recognizedAt || ''}
          error={errors.recognizedAt?.[0]}
          onChange={(val) => setForm({ ...form, recognizedAt: val })}
        />

        <Field
          label="Nguồn dữ liệu *"
          placeholder="Chọn gợi ý hoặc tự nhập..."
          listId="heritage-sources"
          suggestions={SOURCE_SUGGESTIONS}
          value={form.source}
          error={errors.source?.[0]}
          onChange={(val) => setForm({ ...form, source: val })}
        />

        <div>
          <label className="block">
            <span className="block text-xs leading-5 font-semibold text-stone-800">
              Tổ chức nguồn *
            </span>
            <select
              className={`mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-xs text-stone-900 outline-none transition-all cursor-pointer ${errors.sourceOrganization
                ? 'border-red-500'
                : 'border-stone-300 focus:border-[#A50C1E] focus:ring-1 focus:ring-[#A50C1E]/20'
                }`}
              value={form.sourceOrganization}
              onChange={(e) => setForm({ ...form, sourceOrganization: e.target.value })}
            >
              <option value="" className="text-stone-400">
                -- Chọn tổ chức --
              </option>
              {organizations.map((org) => (
                <option key={org.id} value={org.name} className="text-stone-900">
                  {org.name}
                </option>
              ))}
            </select>
            {errors.sourceOrganization && (
              <p className="mt-1 text-[11px] text-red-600">{errors.sourceOrganization[0]}</p>
            )}
          </label>
        </div>

        {/* Hàng 3: Số hiệu + Văn bản PDF + URL (Nhãn đều là block leading-5 nên thẳng tắp) */}
        <Field
          label="Số hiệu quyết định"
          placeholder="VD: 1234/QĐ-BVHTTDL"
          value={form.sourceDocumentNumber || ''}
          onChange={(val) => setForm({ ...form, sourceDocumentNumber: val })}
        />

        <div>
          <span className="block text-xs leading-5 font-semibold text-stone-800">
            Văn bản quyết định (PDF)
          </span>
          <div className="mt-1 flex gap-1.5">
            <input
              placeholder="Mã IPFS CID..."
              className="h-9 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 text-xs text-stone-900 placeholder-stone-400 outline-none focus:border-[#A50C1E] focus:ring-1 focus:ring-[#A50C1E]/20"
              value={form.sourceDocumentCid || ''}
              onChange={(e) => {
                const cleanCid = e.target.value.trim();
                setForm({
                  ...form,
                  sourceDocumentCid: cleanCid,
                  sourceUrl: cleanCid
                    ? `https://gateway.pinata.cloud/ipfs/${cleanCid}`
                    : form.sourceUrl,
                });
              }}
            />
            <label
              title="Tải file PDF quyết định lên IPFS"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#A50C1E] px-3 text-xs font-bold text-white hover:bg-red-800 transition-all"
            >
              <FileText size={13} className="text-white" />
              <span>{uploadingDoc ? 'Đang tải...' : 'PDF'}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={handleUploadLegalDoc}
                disabled={uploadingDoc}
              />
            </label>
          </div>
          {errors.sourceDocumentCid && (
            <p className="mt-1 text-[11px] text-red-600">{errors.sourceDocumentCid[0]}</p>
          )}
        </div>

        <Field
          label="Đường dẫn tham khảo (URL)"
          placeholder="https://..."
          value={form.sourceUrl || ''}
          onChange={(val) => setForm({ ...form, sourceUrl: val })}
        />

        {/* Hàng 4: Địa điểm di sản (Phẳng, không khung viền bọc ngoài) */}
        <div className="col-span-full pt-1">
          <div className="flex items-center gap-1.5 mb-1.5">
            <MapPin size={14} className="text-[#A50C1E] shrink-0" />
            <span className="text-xs font-semibold text-stone-800">Danh sách địa điểm di sản *</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Dropdown Tỉnh / Thành phố */}
            <select
              className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs text-stone-900 outline-none focus:border-[#A50C1E] cursor-pointer"
              value={tempLoc.province}
              onChange={(e) =>
                setTempLoc({
                  province: e.target.value,
                  district: '', // Reset quận/huyện khi đổi tỉnh
                  ward: '',
                })
              }
            >
              <option value="" className="text-stone-400">
                -- Chọn Tỉnh / Thành phố * --
              </option>
              {provinceList.map((prov) => (
                <option key={prov} value={prov} className="text-stone-900">
                  {prov}
                </option>
              ))}
            </select>

            {/* Dropdown Quận / Huyện (Lọc theo Tỉnh đã chọn) */}
            <select
              disabled={!tempLoc.province}
              className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs text-stone-900 outline-none focus:border-[#A50C1E] disabled:bg-stone-100 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
              value={tempLoc.district || ''}
              onChange={(e) => setTempLoc({ ...tempLoc, district: e.target.value })}
            >
              <option value="" className="text-stone-400">
                {tempLoc.province ? '-- Chọn Quận / Huyện --' : '-- Chọn Tỉnh trước --'}
              </option>
              {districtList.map((dist) => (
                <option key={dist} value={dist} className="text-stone-900">
                  {dist}
                </option>
              ))}
            </select>

            {/* Ô nhập Phường / Xã */}
            <input
              placeholder="Phường / Xã (nếu có)"
              className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs text-stone-900 placeholder-stone-400 outline-none focus:border-[#A50C1E]"
              value={tempLoc.ward || ''}
              onChange={(e) => setTempLoc({ ...tempLoc, ward: e.target.value })}
            />

            {/* Nút thêm địa điểm */}
            <button
              type="button"
              disabled={!tempLoc.province}
              className="h-9 rounded-lg border border-stone-300 bg-stone-50 px-3 text-xs font-bold text-stone-800 hover:bg-[#A50C1E] hover:text-white hover:border-[#A50C1E] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
              onClick={handleAddLocation}
            >
              + Thêm địa điểm
            </button>
          </div>

          {form.location && form.location.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {form.location.map((item, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-medium text-[#A50C1E]"
                >
                  <span>
                    {item.province}
                    {item.district && ` › ${item.district}`}
                    {item.ward && ` › ${item.ward}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveLocation(index)}
                    className="text-red-400 hover:text-[#A50C1E] cursor-pointer"
                    aria-label="Xóa địa điểm"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
          {errors.location && <p className="mt-1 text-[11px] text-red-600">{errors.location[0]}</p>}
        </div>

        {/* Hàng 5: Mô tả chi tiết + Upload tư liệu (Phẳng, không khung bọc thừa, cao bằng nhau) */}
        <div className="col-span-full grid grid-cols-1 gap-4 lg:grid-cols-2 items-stretch pt-1">
          {/* Cột trái: Mô tả chi tiết */}
          <label className="flex flex-col">
            <span className="block text-xs leading-5 font-semibold text-stone-800 mb-1.5">
              Mô tả chi tiết *
            </span>
            <textarea
              placeholder="Mô tả lịch sử hình thành, giá trị văn hóa, nghệ thuật, đặc điểm nhận diện của di sản..."
              className={`min-h-[150px] flex-1 w-full rounded-lg border bg-white p-3 text-xs text-stone-900 placeholder-stone-400 outline-none transition-all resize-none ${errors.description
                ? 'border-red-500'
                : 'border-stone-300 focus:border-[#A50C1E] focus:ring-1 focus:ring-[#A50C1E]/20'
                }`}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            {errors.description && (
              <p className="mt-1 text-[11px] text-red-600">{errors.description[0]}</p>
            )}
          </label>

          {/* Cột phải: Khối Upload Media */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs leading-5 font-semibold text-stone-800">
                <UploadCloud size={14} className="text-[#A50C1E]" />
                Tư liệu hình ảnh / Video di sản *
              </span>
              <span className="text-[11px] font-medium text-stone-500">
                Đã tải: {form.media?.length || 0} tệp
              </span>
            </div>

            <div
              className={`flex-1 flex flex-col justify-center [&_svg]:!text-[#A50C1E] ${errors.media ? '[&>div]:!border-red-500' : ''
                }`}
            >
              <MediaUploader
                mediaList={form.media || []}
                onChange={(newList) => {
                  setForm({ ...form, media: newList });
                  if (newList.length > 0 && errors.media) {
                    setErrors((prev) => ({ ...prev, media: undefined }));
                  }
                }}
              />
            </div>

            {errors.media && <p className="mt-1 text-[11px] text-red-600">{errors.media[0]}</p>}
          </div>
        </div>
      </div>

      {/* ================= NÚT HÀNH ĐỘNG ================= */}
      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-stone-200">
        {isEditing && (
          <button
            className="w-full sm:w-auto rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 transition-all cursor-pointer"
            onClick={onCancel}
            type="button"
          >
            Hủy bỏ
          </button>
        )}
        <button
          className="w-full sm:w-auto rounded-lg bg-[#A50C1E] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-800 transition-all cursor-pointer"
          type="submit"
        >
          {isEditing ? 'Lưu thay đổi' : 'Khởi tạo hồ sơ'}
        </button>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  value: string;
  error?: string;
  type?: string;
  placeholder?: string;
  listId?: string;
  suggestions?: string[];
  className?: string;
  onChange: (v: string) => void;
}

function Field({
  label,
  value,
  error,
  type = 'text',
  placeholder,
  listId,
  suggestions,
  className = '',
  onChange,
}: FieldProps) {
  return (
    <div className={className}>
      <label className="block">
        <span className="block text-xs leading-5 font-semibold text-stone-800">{label}</span>
        <input
          type={type}
          list={listId}
          placeholder={placeholder}
          className={`mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-xs text-stone-900 placeholder-stone-400 outline-none transition-all ${error
            ? 'border-red-500'
            : 'border-stone-300 focus:border-[#A50C1E] focus:ring-1 focus:ring-[#A50C1E]/20'
            }`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {listId && suggestions && (
          <datalist id={listId}>
            {suggestions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        )}
        {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
      </label>
    </div>
  );
}
