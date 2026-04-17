import ReactECharts from 'echarts-for-react';

interface Props {
    title: string;
    data: Array<{ time: string; value: number }>;
    color?: string;
    unit?: string;
    height?: number;
}

export default function MetricChart({ title, data, color = '#39FF14', unit = '%', height = 200 }: Props) {
    const option = {
        backgroundColor: 'transparent',
        title: {
            text: title,
            textStyle: { color: '#888', fontSize: 12 },
            left: 0,
            top: 0,
        },
        tooltip: {
            trigger: 'axis',
            backgroundColor: '#1a1a1a',
            borderColor: '#333',
            textStyle: { color: '#e0e0e0' },
            formatter: (params: any) => {
                const p = params[0];
                return `${p.axisValue}<br/>${p.value}${unit}`;
            },
        },
        grid: {
            left: 40,
            right: 10,
            top: 30,
            bottom: 20,
        },
        xAxis: {
            type: 'category',
            data: data.map((d) => d.time),
            axisLine: { lineStyle: { color: '#333' } },
            axisLabel: { color: '#888', fontSize: 10 },
            splitLine: { show: false },
        },
        yAxis: {
            type: 'value',
            axisLine: { show: false },
            axisLabel: { color: '#888', fontSize: 10, formatter: `{value}${unit}` },
            splitLine: { lineStyle: { color: '#222' } },
        },
        series: [
            {
                type: 'line',
                data: data.map((d) => d.value),
                smooth: true,
                showSymbol: false,
                lineStyle: { color, width: 2 },
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: color + '40' },
                            { offset: 1, color: color + '05' },
                        ],
                    },
                },
            },
        ],
    };

    return <ReactECharts option={option} style={{ height }} />;
}
