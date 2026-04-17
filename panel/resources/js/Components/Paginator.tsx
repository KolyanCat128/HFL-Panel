import { Link } from '@inertiajs/react';
import type { Pagination } from '@/types';

interface Props {
    pagination: Pagination;
    baseUrl: string;
}

export default function Paginator({ pagination, baseUrl }: Props) {
    if (!pagination || pagination.total_pages <= 1) return null;

    const pages: number[] = [];
    const { page, total_pages } = pagination;
    const start = Math.max(1, page - 2);
    const end = Math.min(total_pages, page + 2);

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }

    return (
        <div className="flex items-center gap-1 mt-4">
            <Link
                href={`${baseUrl}?page=${Math.max(1, page - 1)}`}
                className={`px-3 py-1 rounded text-sm ${
                    page <= 1 ? 'text-hfl-text-dim cursor-default' : 'text-hfl-text hover:bg-hfl-dark-4'
                }`}
                preserveState
            >
                ‹
            </Link>

            {start > 1 && (
                <>
                    <Link
                        href={`${baseUrl}?page=1`}
                        className="px-3 py-1 rounded text-sm text-hfl-text hover:bg-hfl-dark-4"
                        preserveState
                    >
                        1
                    </Link>
                    {start > 2 && <span className="text-hfl-text-dim">…</span>}
                </>
            )}

            {pages.map((p) => (
                <Link
                    key={p}
                    href={`${baseUrl}?page=${p}`}
                    className={`px-3 py-1 rounded text-sm ${
                        p === page
                            ? 'bg-hfl-green text-black font-bold'
                            : 'text-hfl-text hover:bg-hfl-dark-4'
                    }`}
                    preserveState
                >
                    {p}
                </Link>
            ))}

            {end < total_pages && (
                <>
                    {end < total_pages - 1 && <span className="text-hfl-text-dim">…</span>}
                    <Link
                        href={`${baseUrl}?page=${total_pages}`}
                        className="px-3 py-1 rounded text-sm text-hfl-text hover:bg-hfl-dark-4"
                        preserveState
                    >
                        {total_pages}
                    </Link>
                </>
            )}

            <Link
                href={`${baseUrl}?page=${Math.min(total_pages, page + 1)}`}
                className={`px-3 py-1 rounded text-sm ${
                    page >= total_pages ? 'text-hfl-text-dim cursor-default' : 'text-hfl-text hover:bg-hfl-dark-4'
                }`}
                preserveState
            >
                ›
            </Link>

            <span className="ml-4 text-xs text-hfl-text-dim">
                {pagination.total} total
            </span>
        </div>
    );
}
