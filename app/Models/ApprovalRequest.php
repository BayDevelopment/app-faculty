<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApprovalRequest extends Model
{
    protected $fillable = [
        'model_type',
        'model_id',
        'action',
        'payload',
        'original',
        'status',
        'requested_by',
        'reviewed_by',
        'reviewed_at',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'original' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    public function requester()
    {
        return $this->belongsTo(User::class, 'requested_by');
    }
    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function scopePending($q)
    {
        return $q->where('status', 'pending');
    }
}
